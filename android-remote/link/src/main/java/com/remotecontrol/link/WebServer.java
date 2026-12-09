package com.remotecontrol.link;

import android.content.Context;
import android.util.Base64;
import android.util.Log;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** 외부 라이브러리 없이 만든 아주 작은 HTTP + WebSocket 서버. */
public class WebServer {
    private static final String TAG = "WebServer";
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private static final int MAX_FRAME = 1024 * 1024;
    // 브라우저는 몇 초마다 ping을 보낸다. 이 시간 동안 아무것도 안 오면 죽은 연결로 보고 정리한다.
    private static final int WS_READ_TIMEOUT = 25000;

    public interface Handler {
        void onOpen(Client client);
        void onText(Client client, String text);
        void onClose(Client client);
    }

    /**
     * 연결된 브라우저 하나. 실제 쓰기는 이 클라이언트 전용 스레드 한 개에서만 한다.
     * 그래야 한 클라이언트가 느리거나 죽어도(소켓 쓰기가 막혀도) 다른 클라이언트
     * 전송이나 서버 전체가 멈추지 않는다. 화면(바이너리)은 가장 최신 것만 유지하고
     * 밀린 프레임은 버린다(coalescing); 텍스트·제어 프레임은 순서대로 보낸다.
     */
    public static class Client {
        public final String ip;
        private final Socket socket;
        private final OutputStream out;
        private volatile boolean closed;
        // RemoteService가 쓰는 상태
        public volatile boolean authed;
        public volatile boolean ready = true;   // 이전 프레임을 다 받았는지
        public volatile long sentVersion = -1;   // 마지막으로 보낸 프레임 번호
        public volatile long sentAt;             // 마지막 프레임을 보낸 시각

        private final java.util.ArrayDeque<byte[]> textFrames = new java.util.ArrayDeque<>();
        private byte[] pendingBinary;            // 아직 못 보낸 최신 화면 (한 장만)
        private final Object q = new Object();

        Client(Socket socket, OutputStream out) {
            this.socket = socket;
            this.out = out;
            this.ip = socket.getInetAddress() != null ? socket.getInetAddress().getHostAddress() : "?";
        }

        void startWriter() {
            Thread writer = new Thread(this::writeLoop, "ws-writer");
            writer.setDaemon(true);
            writer.start();
        }

        public boolean isClosed() { return closed; }

        public void sendText(String text) { enqueue(frame(0x1, text.getBytes(StandardCharsets.UTF_8)), false); }

        public void sendBinary(byte[] data) { enqueue(frame(0x2, data), true); }

        void sendControl(int opcode, byte[] payload) { enqueue(frame(opcode, payload), false); }

        private void enqueue(byte[] framed, boolean binary) {
            synchronized (q) {
                if (closed) return;
                if (binary) pendingBinary = framed;      // 최신 화면만 남기고 밀린 건 버림
                else textFrames.addLast(framed);
                q.notifyAll();
            }
        }

        private void writeLoop() {
            try {
                while (true) {
                    byte[] data;
                    synchronized (q) {
                        while (!closed && textFrames.isEmpty() && pendingBinary == null) q.wait();
                        if (closed) return;
                        if (!textFrames.isEmpty()) data = textFrames.pollFirst();   // 제어·텍스트 우선
                        else { data = pendingBinary; pendingBinary = null; }
                    }
                    out.write(data);
                    out.flush();
                }
            } catch (IOException | RuntimeException | InterruptedException e) {
                close();
            }
        }

        public void close() {
            if (closed) return;
            closed = true;
            synchronized (q) { q.notifyAll(); }   // 쓰기 스레드 깨우기
            try { socket.close(); } catch (IOException ignored) { }
        }
    }

    private final Context context;
    private final Handler handler;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private ServerSocket serverSocket;
    private volatile boolean running;

    public WebServer(Context context, Handler handler) {
        this.context = context;
        this.handler = handler;
    }

    public void start(int port) throws IOException {
        serverSocket = new ServerSocket();
        serverSocket.setReuseAddress(true);
        serverSocket.bind(new InetSocketAddress(port));
        running = true;
        Thread t = new Thread(this::acceptLoop, "web-accept");
        t.setDaemon(true);
        t.start();
    }

    public void stop() {
        running = false;
        try { if (serverSocket != null) serverSocket.close(); } catch (IOException ignored) { }
        pool.shutdownNow();
    }

    private void acceptLoop() {
        while (running) {
            try {
                Socket s = serverSocket.accept();
                pool.execute(() -> handleSocket(s));
            } catch (IOException e) {
                if (running) Log.w(TAG, "accept failed", e);
            } catch (RuntimeException e) {
                // 풀이 종료된 경우
                break;
            }
        }
    }

    private void handleSocket(Socket socket) {
        try {
            socket.setTcpNoDelay(true);
            socket.setSoTimeout(15000);   // 요청 헤더가 안 오면 끊는다 (연결만 하고 방치 방지)
            InputStream in = new BufferedInputStream(socket.getInputStream());
            OutputStream out = socket.getOutputStream();

            String requestLine = readLine(in);
            if (requestLine == null) { socket.close(); return; }
            Map<String, String> headers = new HashMap<>();
            String line;
            int count = 0;
            while ((line = readLine(in)) != null && !line.isEmpty() && count++ < 100) {
                int idx = line.indexOf(':');
                if (idx > 0) headers.put(line.substring(0, idx).trim().toLowerCase(Locale.ROOT), line.substring(idx + 1).trim());
            }
            String[] parts = requestLine.split(" ");
            String path = parts.length > 1 ? parts[1] : "/";
            int q = path.indexOf('?');
            if (q >= 0) path = path.substring(0, q);

            String upgrade = headers.get("upgrade");
            if ("/ws".equals(path) && upgrade != null && upgrade.equalsIgnoreCase("websocket")) {
                handleWebSocket(socket, in, out, headers.get("sec-websocket-key"));
            } else if ("/".equals(path) || "/index.html".equals(path)) {
                serveAsset(out, "index.html", "text/html; charset=utf-8");
                socket.close();
            } else {
                byte[] body = "Not found".getBytes(StandardCharsets.UTF_8);
                writeHttp(out, "404 Not Found", "text/plain", body);
                socket.close();
            }
        } catch (IOException e) {
            try { socket.close(); } catch (IOException ignored) { }
        }
    }

    private void serveAsset(OutputStream out, String name, String type) throws IOException {
        try (InputStream is = openAsset(name)) {
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = is.read(b)) > 0) buf.write(b, 0, n);
            writeHttp(out, "200 OK", type, buf.toByteArray());
        }
    }

    /** 앱에 들어 있는 파일(assets)을 연다. */
    protected InputStream openAsset(String name) throws IOException {
        return context.getAssets().open(name);
    }

    private static void writeHttp(OutputStream out, String status, String type, byte[] body) throws IOException {
        String head = "HTTP/1.1 " + status + "\r\n"
                + "Content-Type: " + type + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: no-store\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.UTF_8));
        out.write(body);
        out.flush();
    }

    private void handleWebSocket(Socket socket, InputStream in, OutputStream out, String key) throws IOException {
        if (key == null) { socket.close(); return; }
        String accept;
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            accept = Base64.encodeToString(sha1.digest((key + WS_GUID).getBytes(StandardCharsets.US_ASCII)), Base64.NO_WRAP);
        } catch (Exception e) {
            socket.close();
            return;
        }
        String resp = "HTTP/1.1 101 Switching Protocols\r\n"
                + "Upgrade: websocket\r\nConnection: Upgrade\r\n"
                + "Sec-WebSocket-Accept: " + accept + "\r\n\r\n";
        out.write(resp.getBytes(StandardCharsets.US_ASCII));
        out.flush();

        socket.setSoTimeout(WS_READ_TIMEOUT);   // 연결 후에는 ping 간격보다 넉넉히
        Client client = new Client(socket, out);
        client.startWriter();
        handler.onOpen(client);
        ByteArrayOutputStream fragments = new ByteArrayOutputStream();
        try {
            while (!client.isClosed()) {
                int b0 = in.read();
                int b1 = in.read();
                if (b0 < 0 || b1 < 0) break;
                boolean fin = (b0 & 0x80) != 0;
                int opcode = b0 & 0x0F;
                boolean masked = (b1 & 0x80) != 0;
                long len = b1 & 0x7F;
                if (len == 126) {
                    len = (readByte(in) << 8) | readByte(in);
                } else if (len == 127) {
                    len = 0;
                    for (int i = 0; i < 8; i++) len = (len << 8) | readByte(in);
                }
                if (len > MAX_FRAME || len < 0) break;
                byte[] mask = new byte[4];
                if (masked) readFully(in, mask);
                byte[] payload = new byte[(int) len];
                readFully(in, payload);
                if (masked) for (int i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];

                switch (opcode) {
                    case 0x0: // 이어지는 조각
                    case 0x1: // 텍스트
                        fragments.write(payload);
                        if (fragments.size() > MAX_FRAME) return;
                        if (fin) {
                            String text = new String(fragments.toByteArray(), StandardCharsets.UTF_8);
                            fragments.reset();
                            handler.onText(client, text);
                        }
                        break;
                    case 0x8: // 닫기
                        client.sendControl(0x8, new byte[0]);
                        return;
                    case 0x9: // ping
                        client.sendControl(0xA, payload);
                        break;
                    default: // pong, 바이너리 등은 무시
                        break;
                }
            }
        } catch (IOException ignored) {
        } finally {
            client.close();
            handler.onClose(client);
        }
    }

    /** opcode+payload를 하나의 WebSocket 프레임 바이트 배열로 만든다 (전용 쓰기 스레드가 그대로 보냄). */
    private static byte[] frame(int opcode, byte[] payload) {
        ByteArrayOutputStream b = new ByteArrayOutputStream(payload.length + 10);
        try { writeFrame(b, opcode, payload); } catch (IOException ignored) { }  // 메모리 버퍼라 예외 없음
        return b.toByteArray();
    }

    private static void writeFrame(OutputStream out, int opcode, byte[] payload) throws IOException {
        int len = payload.length;
        byte[] header;
        if (len < 126) {
            header = new byte[]{(byte) (0x80 | opcode), (byte) len};
        } else if (len < 65536) {
            header = new byte[]{(byte) (0x80 | opcode), 126, (byte) (len >> 8), (byte) len};
        } else {
            header = new byte[10];
            header[0] = (byte) (0x80 | opcode);
            header[1] = 127;
            long l = len;
            for (int i = 9; i >= 2; i--) { header[i] = (byte) l; l >>= 8; }
        }
        out.write(header);
        out.write(payload);
    }

    private static int readByte(InputStream in) throws IOException {
        int b = in.read();
        if (b < 0) throw new EOFException();
        return b;
    }

    private static void readFully(InputStream in, byte[] buf) throws IOException {
        int off = 0;
        while (off < buf.length) {
            int n = in.read(buf, off, buf.length - off);
            if (n < 0) throw new EOFException();
            off += n;
        }
    }

    /** CRLF로 끝나는 한 줄을 읽는다 (최대 8KB). */
    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') buf.write(c);
            if (buf.size() > 8192) throw new IOException("header too long");
        }
        if (c < 0 && buf.size() == 0) return null;
        return buf.toString("UTF-8");
    }
}
