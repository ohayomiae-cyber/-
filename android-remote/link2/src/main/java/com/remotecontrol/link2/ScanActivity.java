package com.remotecontrol.link2;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.google.zxing.integration.android.IntentIntegrator;
import com.google.zxing.integration.android.IntentResult;

/** Link2 시작 화면: QR을 찍어서 조작할 기기에 연결한다. */
public class ScanActivity extends Activity {
    private static final String PREF = "link2";
    private static final String KEY_LAST = "lastUrl";
    private Button reconnectButton;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(buildUi());
    }

    @Override
    protected void onResume() {
        super.onResume();
        String last = prefs().getString(KEY_LAST, null);
        reconnectButton.setVisibility(last != null ? View.VISIBLE : View.GONE);
        if (last != null) reconnectButton.setText("지난 기기 다시 연결\n" + hostOf(last));
    }

    private void startScan() {
        new IntentIntegrator(this)
                .setDesiredBarcodeFormats(IntentIntegrator.QR_CODE)
                .setPrompt("Link 앱에 나온 QR을 사각형 안에 맞추세요")
                .setBeepEnabled(true)
                .setOrientationLocked(false)
                .initiateScan();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        IntentResult result = IntentIntegrator.parseActivityResult(requestCode, resultCode, data);
        if (result == null) {
            super.onActivityResult(requestCode, resultCode, data);
            return;
        }
        String contents = result.getContents();
        if (contents == null) {
            Toast.makeText(this, "스캔을 취소했습니다.", Toast.LENGTH_SHORT).show();
            return;
        }
        connect(contents.trim());
    }

    private void connect(String url) {
        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme();
        if (scheme == null || (!scheme.equals("http") && !scheme.equals("https")) || uri.getHost() == null) {
            Toast.makeText(this, "Link 앱의 QR이 아닙니다.", Toast.LENGTH_LONG).show();
            return;
        }
        prefs().edit().putString(KEY_LAST, url).apply();
        startActivity(new Intent(this, ViewerActivity.class).putExtra(ViewerActivity.EXTRA_URL, url));
    }

    private SharedPreferences prefs() {
        return getSharedPreferences(PREF, MODE_PRIVATE);
    }

    private static String hostOf(String url) {
        try {
            return Uri.parse(url).getHost();
        } catch (Exception e) {
            return "";
        }
    }

    // ------------------------------------------------------------ 화면

    private View buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(0xFF111418);
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);

        TextView title = text("Link2", 34, true);
        title.setGravity(Gravity.CENTER);
        root.addView(title);

        TextView sub = text("다른 기기(Link 앱)를 원격으로 조작합니다.", 15, false);
        sub.setGravity(Gravity.CENTER);
        sub.setAlpha(0.7f);
        root.addView(sub, margins(0, dp(8), 0, dp(40)));

        Button scan = new Button(this);
        scan.setText("📷  QR 스캔해서 연결");
        scan.setAllCaps(false);
        scan.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        scan.setTextColor(Color.WHITE);
        scan.setMinHeight(dp(60));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(14));
        bg.setColor(0xFFE01E1E);
        scan.setBackground(bg);
        scan.setOnClickListener(v -> startScan());
        LinearLayout.LayoutParams sp = margins(0, 0, 0, dp(16));
        sp.width = dp(300);
        root.addView(scan, sp);

        reconnectButton = new Button(this);
        reconnectButton.setAllCaps(false);
        reconnectButton.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        reconnectButton.setOnClickListener(v -> {
            String last = prefs().getString(KEY_LAST, null);
            if (last != null) connect(last);
        });
        LinearLayout.LayoutParams rp = margins(0, 0, 0, 0);
        rp.width = dp(300);
        root.addView(reconnectButton, rp);

        TextView help = text("• 조작당할 기기에는 Link 앱을 설치하고 '원격 제어 시작'을 누르세요.\n"
                + "• 두 기기가 같은 Wi‑Fi에 있어야 합니다.\n"
                + "• 연결이 안 되면 Link 앱의 QR을 다시 켠 뒤 스캔하세요.", 13, false);
        help.setAlpha(0.6f);
        help.setLineSpacing(dp(3), 1f);
        root.addView(help, margins(0, dp(44), 0, 0));

        return root;
    }

    private TextView text(String s, int sp, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(Color.WHITE);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private LinearLayout.LayoutParams margins(int l, int t, int r, int b) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.setMargins(l, t, r, b);
        return p;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
