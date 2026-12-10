package com.remotecontrol.link;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.AudioManager;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.ContentResolver;
import android.content.IntentFilter;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Display;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * 원격 제어의 중심: 화면을 캡처해 JPEG로 만들고, 내장 웹 서버로 브라우저에 보내며,
 * 브라우저에서 온 조작 명령을 ControlService(접근성)로 넘긴다.
 */
public class RemoteService extends Service implements WebServer.Handler {
    private static final String TAG = "RemoteService";
    public static final String ACTION_START = "com.remotecontrol.link.START";
    public static final String ACTION_STOP = "com.remotecontrol.link.STOP";
    public static final String EXTRA_RESULT_CODE = "resultCode";
    public static final String EXTRA_DATA = "data";
    public static final int PORT = 8765;

    private static final String CHANNEL_ID = "remote";
    private static final int NOTIFICATION_ID = 1;
    private static final int MAX_FAILURES = 5;
    private static final long LOCKOUT_MS = 60_000;
    private static final String CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

    private static volatile RemoteService instance;

    public static boolean isRunning() { return instance != null; }

    public static String accessCode() { RemoteService s = instance; return s != null ? s.code : null; }

    public static int clientCount() {
        RemoteService s = instance;
        if (s == null) return 0;
        int n = 0;
        for (WebServer.Client c : s.clients) if (c.authed) n++;
        return n;
    }

    // 화면 캡처
    private MediaProjection projection;
    private VirtualDisplay virtualDisplay;
    private ImageReader reader;
    private HandlerThread captureThread;
    private Handler captureHandler;
    private DisplayManager.DisplayListener displayListener;
    private int capW, capH;
    private boolean grabScheduled;
    private long lastGrab;
    private ByteBuffer tmpBuffer;

    // 최신 프레임 (frameLock으로 보호)
    private final Object frameLock = new Object();
    private Bitmap padded;
    private int frameW, frameH;
    private long version = -1;
    private byte[] jpeg;
    private long jpegVersion = -1;

    // 설정 (브라우저에서 바꿈)
    private volatile int maxSize = 1280;
    private volatile int quality = 60;
    private volatile int fps = 15;

    private WebServer server;
    private final Set<WebServer.Client> clients = new CopyOnWriteArraySet<>();
    private final Map<String, long[]> failures = new ConcurrentHashMap<>(); // ip -> {횟수, 차단 해제 시각}
    private Thread sender;
    private volatile boolean alive;
    private String code;
    private PowerManager.WakeLock cpuLock;
    private PowerManager.WakeLock screenLock;   // '어둡게 유지 모드'에서 화면을 켠 채 유지
    private WifiManager.WifiLock wifiLock;
    private volatile boolean dimMode;
    private int savedBrightness = -1, savedBrightnessMode = -1;
    // Extra Dim(화면 추가로 어둡게 하기) 이전 상태 저장: -1 = 저장 안 됨
    private int savedExtraDimOn = -1, savedExtraDimLevel = -1;
    // Settings.Secure 키 (공개 상수가 없어 문자열로 접근)
    private static final String EXTRA_DIM_ON = "reduce_bright_colors_activated";
    private static final String EXTRA_DIM_LEVEL = "reduce_bright_colors_level";

    // 조작 중에 화면이 꺼지면(전원 버튼 등) 다시 켠다
    private final BroadcastReceiver screenOffReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context ctx, Intent i) {
            if (instance != null && clientCount() > 0) rewakeScreen();
        }
    };
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_START.equals(intent.getAction()) && projection == null) {
            code = randomCode();
            createChannel();
            startForegroundCompat(buildNotification());   // 안드로이드 14부터는 반드시 화면 캡처 전에

            int resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, 0);
            Intent data = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(EXTRA_DATA, Intent.class)
                    : intent.getParcelableExtra(EXTRA_DATA);
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
            try {
                projection = data != null ? mpm.getMediaProjection(resultCode, data) : null;
            } catch (RuntimeException e) {
                Log.e(TAG, "getMediaProjection failed", e);
            }
            if (projection == null) {
                toast("화면 공유를 시작하지 못했습니다.");
                stopSelf();
                return START_NOT_STICKY;
            }
            try {
                startEverything();
                instance = this;
            } catch (Exception e) {
                Log.e(TAG, "start failed", e);
                toast("시작 실패: " + e.getMessage());
                stopSelf();
            }
        }
        return START_NOT_STICKY;
    }

    private void startEverything() throws IOException {
        captureThread = new HandlerThread("capture");
        captureThread.start();
        captureHandler = new Handler(captureThread.getLooper());

        projection.registerCallback(new MediaProjection.Callback() {
            @Override
            public void onStop() {
                // 사용자가 알림창 등에서 화면 공유를 끈 경우
                mainHandler.post(RemoteService.this::stopSelf);
            }
        }, captureHandler);

        int[] size = targetSize();
        capW = size[0];
        capH = size[1];
        reader = newReader(capW, capH);
        virtualDisplay = projection.createVirtualDisplay("PhoneRemote", capW, capH, densityDpi(),
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader.getSurface(), null, captureHandler);

        // 화면이 돌아가면 캡처 크기도 바꾼다
        DisplayManager dm = (DisplayManager) getSystemService(DISPLAY_SERVICE);
        displayListener = new DisplayManager.DisplayListener() {
            @Override public void onDisplayAdded(int displayId) { }
            @Override public void onDisplayRemoved(int displayId) { }
            @Override public void onDisplayChanged(int displayId) {
                if (displayId == Display.DEFAULT_DISPLAY) resizeIfNeeded();
            }
        };
        dm.registerDisplayListener(displayListener, captureHandler);

        registerReceiver(screenOffReceiver, new IntentFilter(Intent.ACTION_SCREEN_OFF));

        server = new WebServer(this, this);
        server.start(PORT);

        alive = true;
        sender = new Thread(this::sendLoop, "frame-sender");
        sender.start();

        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        cpuLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "PhoneRemote:cpu");
        cpuLock.acquire();
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (wm != null) {
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(mode, "PhoneRemote:wifi");
            wifiLock.acquire();
        }
    }

    @Override
    public void onDestroy() {
        instance = null;
        alive = false;
        synchronized (frameLock) { frameLock.notifyAll(); }
        if (server != null) server.stop();
        for (WebServer.Client c : clients) c.close();
        clients.clear();
        if (displayListener != null) {
            ((DisplayManager) getSystemService(DISPLAY_SERVICE)).unregisterDisplayListener(displayListener);
        }
        if (virtualDisplay != null) virtualDisplay.release();
        if (reader != null) reader.close();
        if (projection != null) {
            MediaProjection p = projection;
            projection = null;
            p.stop();
        }
        if (captureThread != null) captureThread.quitSafely();
        mainHandler.removeCallbacks(releaseAwake);
        try { unregisterReceiver(screenOffReceiver); } catch (Exception ignored) { }
        restoreBrightness();   // 어둡게 유지 모드였다면 밝기 원복
        if (screenLock != null && screenLock.isHeld()) screenLock.release();
        if (cpuLock != null && cpuLock.isHeld()) cpuLock.release();
        if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        super.onDestroy();
    }

    // ------------------------------------------------------------ 화면 캡처

    private Point realSize() {
        DisplayManager dm = (DisplayManager) getSystemService(DISPLAY_SERVICE);
        Point p = new Point();
        dm.getDisplay(Display.DEFAULT_DISPLAY).getRealSize(p);
        return p;
    }

    private int densityDpi() {
        DisplayMetrics m = getResources().getDisplayMetrics();
        return m.densityDpi;
    }

    /** 긴 변이 maxSize를 넘지 않게 줄인 캡처 크기 (짝수). */
    private int[] targetSize() {
        Point real = realSize();
        double scale = Math.min(1.0, (double) maxSize / Math.max(real.x, real.y));
        int w = Math.max(2, (int) Math.round(real.x * scale) & ~1);
        int h = Math.max(2, (int) Math.round(real.y * scale) & ~1);
        return new int[]{w, h};
    }

    private ImageReader newReader(int w, int h) {
        ImageReader r = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 2);
        r.setOnImageAvailableListener(this::onImageAvailable, captureHandler);
        return r;
    }

    /** 화면 회전·화질 변경 시 캡처 크기를 바꾼다 (캡처 스레드에서 실행). */
    private void resizeIfNeeded() {
        if (virtualDisplay == null) return;
        int[] size = targetSize();
        if (size[0] == capW && size[1] == capH) return;
        ImageReader old = reader;
        capW = size[0];
        capH = size[1];
        reader = newReader(capW, capH);
        virtualDisplay.resize(capW, capH, densityDpi());
        virtualDisplay.setSurface(reader.getSurface());
        old.close();
    }

    /** 새 화면이 나왔을 때: fps에 맞춰 너무 자주 복사하지 않도록 조금 미뤘다가 가장 최근 것만 가져온다. */
    private void onImageAvailable(ImageReader r) {
        if (grabScheduled) return;
        grabScheduled = true;
        long wait = Math.max(0, lastGrab + 1000L / fps - SystemClock.uptimeMillis());
        captureHandler.postDelayed(this::grab, wait);
    }

    private void grab() {
        grabScheduled = false;
        lastGrab = SystemClock.uptimeMillis();
        Image img = null;
        try {
            img = reader.acquireLatestImage();
            if (img == null) return;
            Image.Plane plane = img.getPlanes()[0];
            int pixelStride = plane.getPixelStride();
            int rowStride = plane.getRowStride();
            int w = img.getWidth(), h = img.getHeight();
            int bw = rowStride / pixelStride;
            ByteBuffer src = plane.getBuffer();
            src.rewind();
            int needed = bw * h * 4;
            if (src.remaining() < needed) {   // 마지막 줄 여백이 없는 기기 대응
                if (tmpBuffer == null || tmpBuffer.capacity() < needed) tmpBuffer = ByteBuffer.allocateDirect(needed);
                tmpBuffer.clear();
                tmpBuffer.put(src);
                tmpBuffer.rewind();
                src = tmpBuffer;
            }
            synchronized (frameLock) {
                if (padded == null || padded.getWidth() != bw || padded.getHeight() != h) {
                    padded = Bitmap.createBitmap(bw, h, Bitmap.Config.ARGB_8888);
                }
                padded.copyPixelsFromBuffer(src);
                frameW = w;
                frameH = h;
                version++;
                frameLock.notifyAll();
            }
        } catch (RuntimeException e) {
            Log.w(TAG, "grab failed", e);
        } finally {
            if (img != null) img.close();
        }
    }

    /** 받을 준비가 된 브라우저에 최신 프레임을 보낸다. */
    private void sendLoop() {
        while (alive) {
            byte[] data;
            long v;
            synchronized (frameLock) {
                try {
                    while (alive && !anyoneNeedsFrame()) frameLock.wait(500);
                } catch (InterruptedException e) {
                    return;
                }
                if (!alive) return;
                v = version;
                if (jpegVersion != v) {
                    Bitmap src = padded;
                    if (padded.getWidth() != frameW) src = Bitmap.createBitmap(padded, 0, 0, frameW, frameH);
                    ByteArrayOutputStream out = new ByteArrayOutputStream(128 * 1024);
                    src.compress(Bitmap.CompressFormat.JPEG, quality, out);
                    if (src != padded) src.recycle();
                    jpeg = out.toByteArray();
                    jpegVersion = v;
                }
                data = jpeg;
            }
            long now = SystemClock.uptimeMillis();
            for (WebServer.Client c : clients) {
                if (needsFrame(c, v, now)) {
                    c.ready = false;
                    c.sentVersion = v;
                    c.sentAt = now;
                    c.sendBinary(data);
                }
            }
        }
    }

    private boolean anyoneNeedsFrame() {
        if (padded == null || version < 0) return false;
        long now = SystemClock.uptimeMillis();
        for (WebServer.Client c : clients) if (needsFrame(c, version, now)) return true;
        return false;
    }

    private static boolean needsFrame(WebServer.Client c, long v, long now) {
        // 응답(ack)이 3초 넘게 없으면 잃어버린 것으로 보고 다시 보낸다
        return c.authed && !c.isClosed() && c.sentVersion < v && (c.ready || now - c.sentAt > 3000);
    }

    // ------------------------------------------------------------ 브라우저 메시지

    @Override
    public void onOpen(WebServer.Client client) {
        clients.add(client);
    }

    @Override
    public void onClose(WebServer.Client client) {
        clients.remove(client);
        if (client.authed) { updateNotification(); refreshAwake(); }
    }

    @Override
    public void onText(WebServer.Client c, String text) {
        JSONObject msg;
        try {
            msg = new JSONObject(text);
        } catch (JSONException e) {
            return;
        }
        String type = msg.optString("type");
        if (!c.authed) {
            handleAuth(c, msg);
            return;
        }
        switch (type) {
            case "ping":   // 연결 생존 확인 (브라우저가 주기적으로 보냄)
                send(c, obj("type", "pong"));
                return;
            case "ack":
                c.ready = true;
                wakeSender();
                return;
            case "dim":   // 조작하는 기기에서 '어둡게 유지 모드' 켜고 끄기
                final boolean on = msg.optBoolean("on", false);
                mainHandler.post(() -> applyDim(on, c));
                return;
            case "refresh":
                c.sentVersion = -1;
                wakeSender();
                return;
            case "settings":
                maxSize = clamp(msg.optInt("maxSize", maxSize), 480, 2400);
                quality = clamp(msg.optInt("quality", quality), 10, 95);
                fps = clamp(msg.optInt("fps", fps), 1, 30);
                synchronized (frameLock) { jpegVersion = -1; }
                if (captureHandler != null) captureHandler.post(this::resizeIfNeeded);
                for (WebServer.Client other : clients) other.sentVersion = -1;
                wakeSender();
                return;
            case "action":
                handleAction(c, msg.optString("name"));
                return;
            case "shutdown":   // 조작하는 기기(Link2)에서 원격 제어를 완전히 종료
                send(c, obj("type", "notice", "message", "원격 제어를 종료합니다."));
                mainHandler.post(this::stopSelf);
                return;
            default:
                break;
        }

        ControlService ctl = ControlService.get();
        if (ctl == null) {
            notice(c, "폰에서 '폰 원격제어' 접근성 권한을 켜야 조작할 수 있습니다.");
            return;
        }
        switch (type) {
            case "gesture": {
                JSONArray strokes = msg.optJSONArray("strokes");
                if (strokes != null) ctl.gesture(strokes);
                break;
            }
            case "scroll":
                ctl.swipe(msg.optDouble("x1"), msg.optDouble("y1"), msg.optDouble("x2"), msg.optDouble("y2"),
                        msg.optLong("duration", 250));
                break;
            case "text": {
                String t = msg.optString("text");
                if (t.length() > 5000) t = t.substring(0, 5000);
                if (!t.isEmpty() && !ctl.typeText(t)) notice(c, "글자를 넣을 입력칸을 먼저 탭하세요.");
                break;
            }
            case "key": {
                String k = msg.optString("key");
                boolean ok = true;
                if ("Backspace".equals(k)) ok = ctl.backspace();
                else if ("Enter".equals(k)) ok = ctl.enter();
                else if ("SelectAll".equals(k)) ok = ctl.selectAll();
                if (!ok) notice(c, "글자를 넣을 입력칸을 먼저 탭하세요.");
                break;
            }
            default:
                break;
        }
    }

    private void handleAuth(WebServer.Client c, JSONObject msg) {
        long now = System.currentTimeMillis();
        long[] f = failures.get(c.ip);
        if (f != null && f[0] >= MAX_FAILURES && now < f[1]) {
            send(c, obj("type", "error", "message", "시도가 너무 많습니다. 1분 뒤에 다시 하세요."));
            c.close();
            return;
        }
        String given = msg.optString("code").trim().toLowerCase(Locale.ROOT);
        boolean ok = "auth".equals(msg.optString("type")) && MessageDigest.isEqual(
                given.getBytes(StandardCharsets.UTF_8), code.getBytes(StandardCharsets.UTF_8));
        if (!ok) {
            if (f == null || now >= f[1]) f = new long[]{0, 0};
            f[0]++;
            f[1] = now + LOCKOUT_MS;
            failures.put(c.ip, f);
            send(c, obj("type", "error", "message", "접속 코드가 틀렸습니다."));
            c.close();
            return;
        }
        failures.remove(c.ip);
        Point real = realSize();
        JSONObject hello = obj("type", "hello", "device", Build.MANUFACTURER + " " + Build.MODEL);
        try {
            hello.put("width", real.x).put("height", real.y)
                    .put("control", ControlService.isEnabled()).put("dim", dimMode);
        } catch (JSONException ignored) { }
        send(c, hello);
        c.authed = true;
        updateNotification();
        refreshAwake();   // 연결되면 화면이 꺼지지 않게 유지
        wakeSender();
        mainHandler.post(() -> toast(c.ip + " 에서 원격 접속함"));
    }

    private void handleAction(WebServer.Client c, String name) {
        switch (name) {
            case "volume_up":
            case "volume_down": {
                AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC,
                        "volume_up".equals(name) ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER,
                        AudioManager.FLAG_SHOW_UI);
                return;
            }
            case "wake": {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                @SuppressWarnings("deprecation")
                PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                        | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "PhoneRemote:wake");
                wl.acquire(3000);
                return;
            }
            default: {
                ControlService ctl = ControlService.get();
                if (ctl == null) {
                    notice(c, "폰에서 '폰 원격제어' 접근성 권한을 켜야 조작할 수 있습니다.");
                } else if (!ctl.globalAction(name)) {
                    notice(c, "이 기기에서는 지원하지 않는 기능입니다.");
                }
            }
        }
    }

    private void wakeSender() {
        synchronized (frameLock) { frameLock.notifyAll(); }
    }

    // ------------------------------------------------------------ 화면 꺼짐 방지 / 어둡게 유지
    // 조작 중(연결된 기기가 있는 동안)에는 상대 폰 화면을 켠 채 유지한다. 화면이 꺼지면
    // 캡처가 검게 되고 터치도 안 들어가므로, 이게 '화면 꺼지면 원격이 끊기는' 문제의 해법이다.
    // '어둡게 유지'는 여기에 더해 밝기만 최소로 낮춰 옆에서 꺼진 듯 보이게 하는 선택 기능이다.

    /** 연결된 기기 수에 따라 화면 켜짐(wake lock)을 자동으로 잡거나 푼다. */
    private void refreshAwake() {
        mainHandler.post(() -> {
            mainHandler.removeCallbacks(releaseAwake);
            if (clientCount() > 0) {
                acquireScreenLock();
            } else {
                // 잠깐 끊겼다 바로 재연결되는 경우를 위해 5초 여유를 둔다
                mainHandler.postDelayed(releaseAwake, 5000);
            }
        });
    }

    private final Runnable releaseAwake = new Runnable() {
        @Override public void run() {
            if (clientCount() > 0) return;
            if (screenLock != null && screenLock.isHeld()) screenLock.release();
            if (dimMode) { dimMode = false; restoreBrightness(); restoreExtraDim(); }
        }
    };

    @SuppressWarnings("deprecation")
    private void acquireScreenLock() {
        if (screenLock == null) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            screenLock = pm.newWakeLock(
                    PowerManager.SCREEN_DIM_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
                    "PhoneRemote:screen");
            screenLock.setReferenceCounted(false);
        }
        if (!screenLock.isHeld()) screenLock.acquire();
    }

    /** 화면이 꺼지면(주로 전원 버튼) 조작 중일 때 다시 켠다. */
    @SuppressWarnings("deprecation")
    private void rewakeScreen() {
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "PhoneRemote:rewake");
        wl.acquire(3000);
        acquireScreenLock();
    }

    /** '어둡게 유지' 토글: 밝기만 담당한다 (화면 켜짐은 연결 상태가 관리). */
    private void applyDim(boolean on, WebServer.Client c) {
        if (on) {
            acquireScreenLock();
            dimMode = true;
            if (canWriteSettings()) {
                applyBrightnessZero();
                boolean extra = applyExtraDim();
                if (c != null) notice(c, extra
                        ? "어둡게 유지 모드 켜짐 (밝기 최소 + 추가 어둡게)"
                        : "어둡게 유지 모드 켜짐 (밝기 최소). 더 캄캄하게 하려면 PC 설정 스크립트로 '추가 어둡게' 권한을 켜세요.");
            } else {
                if (c != null) notice(c, "화면을 켠 채 유지합니다. 완전히 어둡게 하려면 상대 폰의 '설정 변경' 권한이 필요합니다. 지금 그 설정 화면을 엽니다 — 여기서 바로 허용으로 켜 주세요.");
                openWriteSettings();
            }
        } else {
            dimMode = false;
            restoreBrightness();   // 화면 켜짐 자체는 연결이 유지하므로 여기서 풀지 않는다
            restoreExtraDim();
            if (c != null) notice(c, "어둡게 유지 모드 꺼짐 (화면은 계속 켜 둠)");
        }
        broadcastDim();
    }

    private void broadcastDim() {
        JSONObject o = new JSONObject();
        try { o.put("type", "dim").put("on", dimMode); } catch (JSONException ignored) { }
        for (WebServer.Client cl : clients) if (cl.authed) cl.sendText(o.toString());
    }

    private boolean canWriteSettings() {
        return Settings.System.canWrite(this);
    }

    private void applyBrightnessZero() {
        try {
            ContentResolver cr = getContentResolver();
            if (savedBrightness < 0) {
                savedBrightnessMode = Settings.System.getInt(cr, Settings.System.SCREEN_BRIGHTNESS_MODE,
                        Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
                savedBrightness = Settings.System.getInt(cr, Settings.System.SCREEN_BRIGHTNESS, 100);
            }
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS_MODE,
                    Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS, 0);
        } catch (Exception e) {
            Log.w(TAG, "밝기 낮추기 실패", e);
        }
    }

    private void restoreBrightness() {
        if (savedBrightness < 0) return;
        try {
            ContentResolver cr = getContentResolver();
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS_MODE, savedBrightnessMode);
            Settings.System.putInt(cr, Settings.System.SCREEN_BRIGHTNESS, savedBrightness);
        } catch (Exception e) {
            Log.w(TAG, "밝기 되돌리기 실패", e);
        }
        savedBrightness = -1;
        savedBrightnessMode = -1;
    }

    /**
     * Extra Dim(화면 추가로 어둡게 하기)을 켠다. 디스플레이 색 변환이라 캡처 화면에는 안 잡히고
     * 이 폰 패널만 더 캄캄해진다. Settings.Secure 쓰기라 WRITE_SECURE_SETTINGS 권한이 필요하고,
     * 그 권한은 PC의 adb(설정 스크립트)로만 줄 수 있다. 권한이 없으면 조용히 실패한다.
     * @return 실제로 켜졌으면 true
     */
    private boolean applyExtraDim() {
        try {
            ContentResolver cr = getContentResolver();
            if (savedExtraDimOn < 0) {
                savedExtraDimOn = Settings.Secure.getInt(cr, EXTRA_DIM_ON, 0);
                savedExtraDimLevel = Settings.Secure.getInt(cr, EXTRA_DIM_LEVEL, 50);
            }
            Settings.Secure.putInt(cr, EXTRA_DIM_LEVEL, 80);   // 0~100, 클수록 더 어두움
            Settings.Secure.putInt(cr, EXTRA_DIM_ON, 1);
            return Settings.Secure.getInt(cr, EXTRA_DIM_ON, 0) == 1;
        } catch (Exception e) {
            // 권한 없음(SecurityException) 또는 미지원 기기 → 밝기 0만 적용된 상태로 둔다
            Log.i(TAG, "추가 어둡게(Extra Dim) 적용 안 됨: " + e.getMessage());
            savedExtraDimOn = -1;
            savedExtraDimLevel = -1;
            return false;
        }
    }

    private void restoreExtraDim() {
        if (savedExtraDimOn < 0) return;
        try {
            ContentResolver cr = getContentResolver();
            Settings.Secure.putInt(cr, EXTRA_DIM_LEVEL, savedExtraDimLevel);
            Settings.Secure.putInt(cr, EXTRA_DIM_ON, savedExtraDimOn);
        } catch (Exception e) {
            Log.w(TAG, "추가 어둡게 되돌리기 실패", e);
        }
        savedExtraDimOn = -1;
        savedExtraDimLevel = -1;
    }

    private void openWriteSettings() {
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + getPackageName()))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            Log.w(TAG, "설정 변경 화면 열기 실패", e);
        }
    }

    private static void send(WebServer.Client c, JSONObject o) { c.sendText(o.toString()); }

    private static void notice(WebServer.Client c, String message) {
        send(c, obj("type", "notice", "message", message));
    }

    private static JSONObject obj(String... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) o.put(kv[i], kv[i + 1]);
        } catch (JSONException ignored) { }
        return o;
    }

    private static int clamp(int v, int lo, int hi) { return Math.max(lo, Math.min(hi, v)); }

    private static String randomCode() {
        SecureRandom r = new SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) sb.append(CODE_ALPHABET.charAt(r.nextInt(CODE_ALPHABET.length())));
        return sb.toString();
    }

    private void toast(String text) {
        mainHandler.post(() -> Toast.makeText(getApplicationContext(), text, Toast.LENGTH_SHORT).show());
    }

    // ------------------------------------------------------------ 알림

    private void createChannel() {
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "원격 제어", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("원격 제어가 켜져 있는 동안 표시됩니다.");
        getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }

    private Notification buildNotification() {
        // 실수로 꺼지는 것을 막기 위해 알림에는 '중지' 버튼을 두지 않는다.
        // 종료는 조작하는 기기(Link2)에서 하거나, 앱을 열어 확인 창을 거쳐서만 가능하다.
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        int n = clientCount();
        String text = "접속 코드 " + code + (n > 0 ? " · " + n + "대 연결됨" : " · 연결 기다리는 중");
        return new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(n > 0 ? "원격으로 조작되는 중" : "원격 제어 켜짐")
                .setContentText(text)
                .setContentIntent(open)
                .setOngoing(true)
                .build();
    }

    private void updateNotification() {
        mainHandler.post(() -> {
            if (instance == null) return;
            getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, buildNotification());
        });
    }

    private void startForegroundCompat(Notification n) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        } else {
            startForeground(NOTIFICATION_ID, n);
        }
    }

    // ------------------------------------------------------------ 주소

    /** 이 폰의 IPv4 주소들 (Wi‑Fi, 핫스팟, Tailscale 등). */
    public static List<String> localAddresses() {
        List<String> list = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && !a.isLinkLocalAddress()) list.add(a.getHostAddress());
                }
            }
        } catch (Exception ignored) { }
        return list;
    }

    /** QR·수동 접속에 쓸 가장 알맞은 주소를 고른다 (조작하는 기기와 같은 Wi‑Fi일 가능성이 높은 것). */
    public static String bestAddress() {
        List<String> ips = localAddresses();
        if (ips.isEmpty()) return null;
        // 일반 가정용 Wi‑Fi 대역을 먼저, Tailscale(100.x) 같은 것은 나중에
        for (String ip : ips) if (ip.startsWith("192.168.")) return ip;
        for (String ip : ips) if (ip.startsWith("10.") || ip.startsWith("172.")) return ip;
        for (String ip : ips) if (!ip.startsWith("100.")) return ip;
        return ips.get(0);
    }

    /** Link2가 QR로 읽어 접속할 전체 주소. 예: http://192.168.0.5:8765/#code=abcd1234 */
    public static String connectUrl() {
        RemoteService s = instance;
        String ip = bestAddress();
        if (s == null || ip == null) return null;
        return "http://" + ip + ":" + PORT + "/#code=" + s.code;
    }
}
