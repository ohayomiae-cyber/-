package com.remotecontrol.link;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;


public class MainActivity extends Activity {
    private static final int REQ_CAPTURE = 1;
    private static final int REQ_NOTIFY = 2;

    private TextView accessStatus, runStatus, addressView, codeView, clientsView;
    private Button accessButton, startButton, stopButton;
    private LinearLayout infoBox;
    private ImageView qrView;
    private boolean settingUp;
    private String qrShown;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable ticker = new Runnable() {
        @Override public void run() {
            refresh();
            handler.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(buildUi());
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        handler.post(ticker);
    }

    @Override
    protected void onPause() {
        super.onPause();
        handler.removeCallbacks(ticker);
    }

    // ------------------------------------------------------------ 동작

    private void openAccessibilitySettings() {
        settingUp = true;   // 돌아와서 켜져 있으면 바로 다음 단계로 넘어가게
        String svc = new ComponentName(this, ControlService.class).flattenToString();
        try {
            // 가능하면 접근성 목록에서 바로 이 앱 항목을 펼쳐/강조해 준다 (기기에 따라 무시될 수 있음)
            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            Bundle args = new Bundle();
            args.putString(":settings:fragment_args_key", svc);
            i.putExtra(":settings:fragment_args_key", svc);
            i.putExtra(":settings:show_fragment_args", args);
            startActivity(i);
            Toast.makeText(this, "목록에서 'Link'를 찾아 켜세요", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            try {
                startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            } catch (Exception e2) {
                Toast.makeText(this, "설정을 열 수 없습니다.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void openAppInfo() {
        try {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            // 이 화면에서는 '제한된 설정 허용'이 ⋮ 메뉴 안에 있고, 거기로 바로 가는 링크는 안드로이드가 제공하지 않는다.
            Toast.makeText(this, "오른쪽 위 ⋮ 를 누르고 → '제한된 설정 허용'을 누르세요", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "앱 정보를 열 수 없습니다.", Toast.LENGTH_SHORT).show();
        }
    }

    private void startRemote() {
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE);
    }

    private void stopRemote() {
        settingUp = false;
        startService(new Intent(this, RemoteService.class).setAction(RemoteService.ACTION_STOP));
        handler.postDelayed(this::refresh, 300);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_CAPTURE) return;
        if (resultCode != RESULT_OK || data == null) {
            Toast.makeText(this, "화면 공유를 허용해야 원격 제어를 쓸 수 있습니다.", Toast.LENGTH_SHORT).show();
            return;
        }
        Intent svc = new Intent(this, RemoteService.class)
                .setAction(RemoteService.ACTION_START)
                .putExtra(RemoteService.EXTRA_RESULT_CODE, resultCode)
                .putExtra(RemoteService.EXTRA_DATA, data);
        startForegroundService(svc);
        handler.postDelayed(this::refresh, 500);
    }

    private void refresh() {
        boolean access = ControlService.isEnabled();
        accessStatus.setText(access ? "✅ 조작 권한(접근성) 켜짐" : "⚠️ 조작 권한(접근성) 꺼짐 — 화면 보기만 됩니다");
        accessButton.setText(access ? "접근성 설정 열기" : "1. 조작 권한 켜기 (접근성)");

        boolean running = RemoteService.isRunning();
        // 접근성을 막 켜고 돌아왔으면, 곧바로 화면 공유 단계로 넘어간다 (탭 수 줄이기)
        if (access && settingUp && !running) {
            settingUp = false;
            Toast.makeText(this, "권한 완료 — 화면 공유를 허용하면 바로 시작됩니다", Toast.LENGTH_SHORT).show();
            startRemote();
            return;
        }
        startButton.setVisibility(running ? View.GONE : View.VISIBLE);
        stopButton.setVisibility(running ? View.VISIBLE : View.GONE);
        infoBox.setVisibility(running ? View.VISIBLE : View.GONE);
        runStatus.setText(running ? "🟢 원격 제어 켜짐" : "⚪ 원격 제어 꺼짐");
        if (running) {
            String url = RemoteService.connectUrl();
            if (url != null && !url.equals(qrShown)) {
                qrShown = url;
                Bitmap qr = Qr.encode(url, dp(220));
                if (qr != null) qrView.setImageBitmap(qr);
            }
            String ip = RemoteService.bestAddress();
            addressView.setText(ip != null ? "http://" + ip + ":" + RemoteService.PORT : "네트워크에 연결되어 있지 않습니다");
            codeView.setText(RemoteService.accessCode());
            int n = RemoteService.clientCount();
            clientsView.setText(n > 0 ? "🟢 지금 " + n + "대가 조작 중" : "상대 기기의 QR 스캔을 기다리는 중…");
        } else {
            qrShown = null;
        }
    }

    // ------------------------------------------------------------ 화면 구성

    private View buildUi() {
        int pad = dp(20);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, pad + dp(16), pad, pad);

        root.addView(text("Link", 28, true));
        TextView sub = text("이 폰을 다른 기기에서 조작할 수 있게 합니다. 켜면 나오는 QR을 상대 기기의 Link2 앱으로 찍으세요.", 14, false);
        sub.setAlpha(0.7f);
        root.addView(sub, margins(0, dp(6), 0, dp(20)));

        accessStatus = text("", 15, false);
        root.addView(accessStatus);
        accessButton = button("", v -> openAccessibilitySettings(), false);
        root.addView(accessButton, margins(0, dp(8), 0, 0));
        TextView restricted = text("접근성에서 Link가 회색이고 '제한된 설정으로 제어됨 / 액세스가 거부됨'이 뜨나요?\n"
                + "→ 아래 '앱 정보 열기'를 누르고 → 오른쪽 위 ⋮ → '제한된 설정 허용'을 누른 뒤,\n"
                + "   다시 '조작 권한 켜기'로 돌아와 Link를 켜세요. (한 번만 하면 됩니다)", 12, false);
        restricted.setAlpha(0.75f);
        restricted.setLineSpacing(dp(2), 1f);
        root.addView(restricted, margins(0, dp(8), 0, dp(6)));
        root.addView(button("앱 정보 열기 (제한된 설정 허용)", v -> openAppInfo(), false), margins(0, dp(2), 0, dp(24)));

        runStatus = text("", 15, false);
        root.addView(runStatus);
        startButton = button("2. 원격 제어 시작", v -> startRemote(), true);
        root.addView(startButton, margins(0, dp(8), 0, 0));
        stopButton = button("원격 제어 중지", v -> stopRemote(), false);
        root.addView(stopButton, margins(0, dp(8), 0, 0));

        infoBox = new LinearLayout(this);
        infoBox.setOrientation(LinearLayout.VERTICAL);
        infoBox.setPadding(dp(16), dp(16), dp(16), dp(16));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(14));
        bg.setColor(0x224F8CFF);
        infoBox.setBackground(bg);
        infoBox.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView qrTitle = text("상대 기기의 Link2 앱으로 이 QR을 찍으세요", 14, true);
        qrTitle.setGravity(Gravity.CENTER);
        infoBox.addView(qrTitle, margins(0, 0, 0, dp(12)));

        qrView = new ImageView(this);
        GradientDrawable white = new GradientDrawable();
        white.setColor(0xFFFFFFFF);
        white.setCornerRadius(dp(8));
        qrView.setBackground(white);
        int qp = dp(10);
        qrView.setPadding(qp, qp, qp, qp);
        LinearLayout.LayoutParams qlp = new LinearLayout.LayoutParams(dp(230), dp(230));
        qlp.gravity = Gravity.CENTER_HORIZONTAL;
        infoBox.addView(qrView, qlp);

        TextView manual = text("QR이 안 되면 브라우저에 직접 입력", 12, false);
        manual.setGravity(Gravity.CENTER);
        manual.setAlpha(0.7f);
        infoBox.addView(manual, margins(0, dp(16), 0, dp(2)));
        addressView = text("", 15, true);
        addressView.setGravity(Gravity.CENTER);
        addressView.setTextIsSelectable(true);
        infoBox.addView(addressView);
        TextView codeLabel = text("접속 코드", 12, false);
        codeLabel.setGravity(Gravity.CENTER);
        codeLabel.setAlpha(0.7f);
        infoBox.addView(codeLabel, margins(0, dp(6), 0, 0));
        codeView = text("", 24, true);
        codeView.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        codeView.setLetterSpacing(0.15f);
        codeView.setGravity(Gravity.CENTER);
        codeView.setTextIsSelectable(true);
        infoBox.addView(codeView);
        clientsView = text("", 13, false);
        clientsView.setGravity(Gravity.CENTER);
        infoBox.addView(clientsView, margins(0, dp(12), 0, 0));
        root.addView(infoBox, margins(0, dp(16), 0, 0));

        TextView help = text("• 조작하는 기기에는 Link2 앱을 설치하고, 이 QR을 찍으면 됩니다.\n"
                + "• 두 기기가 같은 Wi‑Fi에 연결되어 있어야 합니다. 밖에서 쓰려면 두 기기에 Tailscale 앱을 설치하세요.\n"
                + "• 접속 코드는 시작할 때마다 바뀝니다. QR을 아는 사람은 이 폰을 조작할 수 있으니 조심하세요.\n"
                + "• 은행·결제 앱처럼 화면 캡처를 막은 앱은 검게 보입니다.\n"
                + "• 화면이 꺼져 있으면 원격에서 '화면 켜기'를 누르세요. 잠금(PIN) 화면은 보안상 원격으로 볼 수 없습니다.", 13, false);
        help.setAlpha(0.7f);
        help.setLineSpacing(dp(3), 1f);
        root.addView(help, margins(0, dp(24), 0, 0));

        ScrollView scroll = new ScrollView(this);
        scroll.addView(root);
        return scroll;
    }

    private TextView text(String s, int sp, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private Button button(String s, View.OnClickListener l, boolean primary) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        b.setOnClickListener(l);
        b.setGravity(Gravity.CENTER);
        if (primary) {
            GradientDrawable bg = new GradientDrawable();
            bg.setCornerRadius(dp(12));
            bg.setColor(0xFF4F8CFF);
            b.setBackground(bg);
            b.setTextColor(Color.WHITE);
            b.setMinHeight(dp(52));
        }
        return b;
    }

    private LinearLayout.LayoutParams margins(int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.setMargins(l, t, r, b);
        return p;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
