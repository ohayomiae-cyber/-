package com.remotecontrol.link2;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

/** 조작 화면: Link 앱이 보내는 화면을 WebView로 띄우고, 터치·입력을 되돌려 보낸다. */
public class ViewerActivity extends AppCompatActivity {
    public static final String EXTRA_URL = "url";
    private static final int MAX_RETRIES = 5;
    private WebView web;
    private TextView error;
    private String url;
    private boolean failed;
    private int retries;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        immersive();

        url = getIntent().getStringExtra(EXTRA_URL);
        if (url == null) { finish(); return; }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setBuiltInZoomControls(false);
        web.setBackgroundColor(Color.BLACK);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false; // 같은 서버 안에서만 이동
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError err) {
                if (request.isForMainFrame()) retryOrFail();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse resp) {
                if (request.isForMainFrame()) retryOrFail();
            }

            @Override
            public void onPageFinished(WebView view, String u) {
                // 페이지가 실제로 뜨면 성공으로 보고 재시도 횟수를 초기화한다.
                if (u != null && !"about:blank".equals(u)) { retries = 0; failed = false; }
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        error = new TextView(this);
        error.setText("연결하지 못했습니다.\n\nLink 앱에서 '원격 제어 시작'이 켜져 있는지,\n두 기기가 같은 Wi‑Fi인지 확인하세요.\n\n화면을 탭하면 다시 시도합니다.\n(계속 안 되면 뒤로 가서 다시 스캔)");
        error.setTextColor(Color.WHITE);
        error.setTextSize(16);
        error.setGravity(android.view.Gravity.CENTER);
        error.setPadding(48, 48, 48, 48);
        error.setVisibility(View.GONE);
        error.setOnClickListener(v -> retryNow());
        root.addView(error, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        web.loadUrl(url);
    }

    /** 첫 로딩이 실패하면 잠깐 뒤 몇 번 자동으로 다시 시도하고, 그래도 안 되면 안내를 보여 준다. */
    private void retryOrFail() {
        if (failed) return;
        if (retries < MAX_RETRIES) {
            retries++;
            web.postDelayed(() -> { if (!failed) web.loadUrl(url); }, 1500);
        } else {
            runOnUiThread(() -> {
                failed = true;
                web.setVisibility(View.GONE);
                error.setVisibility(View.VISIBLE);
            });
        }
    }

    /** 사용자가 안내 화면을 탭했을 때: 다시 처음부터 시도. */
    private void retryNow() {
        failed = false;
        retries = 0;
        error.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(url);
    }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
        }
        super.onDestroy();
    }
}
