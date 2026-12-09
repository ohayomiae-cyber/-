package com.remotecontrol.link;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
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

/**
 * 설치 후 단계별로 설정을 안내하는 화면.
 * 필수 단계(접근성 + 알림)가 모두 끝나야 '원격 제어 시작' 버튼이 켜진다.
 */
public class MainActivity extends Activity {
    public static final String ACTION_CONFIRM_STOP = "com.remotecontrol.link.CONFIRM_STOP";
    private static final int REQ_CAPTURE = 1;
    private static final int REQ_NOTIFY = 2;

    // 설정 단계
    private LinearLayout setupSection;
    private TextView step1Title, step1Desc, step2Title, step2Desc, lockHint;
    private Button step1Btn, step1Restricted, step2Btn, startButton, stopButton;
    // 실행 중 표시
    private LinearLayout infoBox;
    private ImageView qrView;
    private TextView runStatus, addressView, codeView, clientsView;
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
        handleIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent != null && ACTION_CONFIRM_STOP.equals(intent.getAction()) && RemoteService.isRunning()) {
            confirmStop();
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

    // ------------------------------------------------------------ 상태 판단

    private boolean accessOn() {
        return ControlService.isEnabled();
    }

    private boolean notifOn() {
        return Build.VERSION.SDK_INT < 33
                || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean ready() {
        return accessOn() && notifOn();
    }

    // ------------------------------------------------------------ 각 단계 동작

    private void openAccessibilitySettings() {
        String svc = new ComponentName(this, ControlService.class).flattenToString();
        try {
            // 가능하면 접근성 목록에서 바로 Link 항목을 강조해 준다 (기기에 따라 무시될 수 있음)
            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            Bundle args = new Bundle();
            args.putString(":settings:fragment_args_key", svc);
            i.putExtra(":settings:fragment_args_key", svc);
            i.putExtra(":settings:show_fragment_args", args);
            startActivity(i);
            Toast.makeText(this, "목록에서 'Link'를 찾아 켜세요", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            try { startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); }
            catch (Exception e2) { Toast.makeText(this, "설정을 열 수 없습니다.", Toast.LENGTH_SHORT).show(); }
        }
    }

    private void openAppInfo() {
        try {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            // '제한된 설정 허용'은 ⋮ 메뉴 안에 있고, 거기로 바로 가는 링크는 안드로이드가 제공하지 않는다.
            Toast.makeText(this, "오른쪽 위 ⋮ → '제한된 설정 허용'을 누르세요", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "앱 정보를 열 수 없습니다.", Toast.LENGTH_SHORT).show();
        }
    }

    /** 알림 권한: 처음엔 시스템 창으로 요청하고, 영구 거부되면 알림 설정으로 보낸다 (항상 완료 가능하게). */
    private void setupNotif() {
        if (notifOn()) { openNotifSettings(); return; }
        boolean asked = getPreferences(MODE_PRIVATE).getBoolean("notifAsked", false);
        if (!asked || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("notifAsked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
        } else {
            openNotifSettings();
            Toast.makeText(this, "'알림'을 켜 주세요", Toast.LENGTH_LONG).show();
        }
    }

    private void openNotifSettings() {
        try {
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(i);
        } catch (Exception e) {
            openAppInfo();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        refresh();
    }

    private void startRemote() {
        if (!ready()) { Toast.makeText(this, "위 단계를 먼저 끝내세요", Toast.LENGTH_SHORT).show(); return; }
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE);
    }

    /** 실수로 끄는 것을 막기 위해 확인 창을 거친다. */
    private void confirmStop() {
        if (!RemoteService.isRunning()) return;
        new AlertDialog.Builder(this)
                .setTitle("원격 제어를 중지할까요?")
                .setMessage("중지하면 상대 기기에서 더 이상 이 폰을 볼 수도, 조작할 수도 없습니다.")
                .setPositiveButton("중지", (d, w) -> stopRemote())
                .setNegativeButton("계속 사용", null)
                .show();
    }

    private void stopRemote() {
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

    // ------------------------------------------------------------ 화면 갱신

    private void refresh() {
        boolean access = accessOn(), notif = notifOn(), running = RemoteService.isRunning();

        step1Title.setText(access ? "✅ 1단계 · 조작 권한 (완료)" : "① 1단계 · 조작 권한 (접근성)");
        step1Btn.setText(access ? "접근성 설정 다시 열기" : "접근성 켜기");
        step1Restricted.setVisibility(access ? View.GONE : View.VISIBLE);

        step2Title.setText(notif ? "✅ 2단계 · 알림 권한 (완료)" : "② 2단계 · 알림 권한");
        step2Btn.setVisibility(notif ? View.GONE : View.VISIBLE);

        boolean ready = access && notif;
        startButton.setEnabled(ready);
        startButton.setAlpha(ready ? 1f : 0.45f);
        startButton.setText(ready ? "▶ 원격 제어 시작" : "원격 제어 시작");
        lockHint.setText(ready ? "모든 준비 완료! 아래 버튼으로 시작하세요." : "🔒 위 단계를 모두 끝내면 시작할 수 있어요.");

        setupSection.setVisibility(running ? View.GONE : View.VISIBLE);
        startButton.setVisibility(running ? View.GONE : View.VISIBLE);
        stopButton.setVisibility(running ? View.VISIBLE : View.GONE);
        infoBox.setVisibility(running ? View.VISIBLE : View.GONE);
        runStatus.setVisibility(running ? View.VISIBLE : View.GONE);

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
        TextView sub = text("이 폰을 다른 기기에서 조작할 수 있게 합니다. 아래 단계를 차례로 끝낸 뒤 시작하세요.", 14, false);
        sub.setAlpha(0.7f);
        root.addView(sub, margins(0, dp(6), 0, dp(18)));

        // ----- 설정 단계 묶음 -----
        setupSection = new LinearLayout(this);
        setupSection.setOrientation(LinearLayout.VERTICAL);
        root.addView(setupSection, margins(0, 0, 0, 0));

        // 1단계: 접근성
        LinearLayout c1 = card();
        step1Title = text("", 17, true);
        c1.addView(step1Title);
        step1Desc = text("다른 기기의 터치·스와이프·글자 입력을 이 폰에 전달하려면 켜야 합니다.", 13, false);
        step1Desc.setAlpha(0.7f);
        c1.addView(step1Desc, margins(0, dp(4), 0, dp(10)));
        step1Btn = button("접근성 켜기", v -> openAccessibilitySettings(), true);
        c1.addView(step1Btn);
        step1Restricted = linkButton("접근성에서 Link가 회색인가요? → '제한된 설정 허용' 하기", v -> openAppInfo());
        c1.addView(step1Restricted, margins(0, dp(8), 0, 0));
        setupSection.addView(c1, margins(0, 0, 0, dp(14)));

        // 2단계: 알림
        LinearLayout c2 = card();
        step2Title = text("", 17, true);
        c2.addView(step2Title);
        step2Desc = text("원격 제어 중임을 알려 주고, 빠르게 '중지'할 수 있게 합니다.", 13, false);
        step2Desc.setAlpha(0.7f);
        c2.addView(step2Desc, margins(0, dp(4), 0, dp(10)));
        step2Btn = button("알림 허용", v -> setupNotif(), true);
        c2.addView(step2Btn);
        setupSection.addView(c2, margins(0, 0, 0, dp(16)));

        // 잠금 안내 + 시작 버튼
        lockHint = text("", 13, true);
        lockHint.setGravity(Gravity.CENTER);
        setupSection.addView(lockHint, margins(0, 0, 0, dp(8)));

        startButton = button("원격 제어 시작", v -> startRemote(), true);
        startButton.setMinHeight(dp(58));
        root.addView(startButton, margins(0, 0, 0, dp(8)));

        stopButton = button("원격 제어 중지", v -> confirmStop(), false);
        root.addView(stopButton, margins(0, 0, 0, dp(8)));

        runStatus = text("🟢 원격 제어 켜짐", 15, true);
        runStatus.setGravity(Gravity.CENTER);
        root.addView(runStatus, margins(0, dp(4), 0, 0));

        // ----- 실행 중: QR 안내 -----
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
        root.addView(infoBox, margins(0, dp(12), 0, 0));

        TextView help = text("• 조작하는 기기에는 Link2 앱을 설치하고 이 QR을 찍으면 됩니다.\n"
                + "• 두 기기가 같은 Wi‑Fi에 있어야 합니다. 밖에서 쓰려면 두 기기에 Tailscale 앱을 설치하세요.\n"
                + "• 은행·결제 앱과 잠금(PIN) 화면은 보안상 검게 보입니다.\n"
                + "• PC로 한 번에 설정하려면 저장소의 setup 스크립트를 쓰면 접근성까지 자동으로 켜집니다.", 13, false);
        help.setAlpha(0.6f);
        help.setLineSpacing(dp(3), 1f);
        root.addView(help, margins(0, dp(22), 0, 0));

        ScrollView scroll = new ScrollView(this);
        scroll.addView(root);
        return scroll;
    }

    // ------------------------------------------------------------ 위젯 헬퍼

    private LinearLayout card() {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        int p = dp(16);
        c.setPadding(p, p, p, p);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(14));
        bg.setColor(0x22808080);
        c.setBackground(bg);
        return c;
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
            b.setMinHeight(dp(50));
        }
        return b;
    }

    /** 테두리 없는 작은 보조 버튼 (강조색 글자). */
    private Button linkButton(String s, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        b.setTextColor(0xFF4F8CFF);
        b.setBackgroundColor(Color.TRANSPARENT);
        b.setPadding(0, dp(4), 0, dp(4));
        b.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        b.setOnClickListener(l);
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
