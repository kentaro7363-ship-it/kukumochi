package com.kukumochi.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.IOException;
import java.util.Collections;

/**
 * 九九のうた（YouTube の公式プレーヤー）。アプリの中でインターネットを使うのはこの画面だけ。
 * ゲーム本体の WebView とは分けてあり、セーブデータにもマイクにも触れない。
 */
public class SongActivity extends Activity {
    static final String DAN = "dan";
    /** YouTube は埋め込み元（Referer）がないと再生しない。アプリの ID を名乗り、中身は assets から返す。 */
    private static final String HOST = "com.kukumochi.app";

    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(0xFF, 0xEE, 0xF0));
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new Client());
        root.addView(web);
        setContentView(root);
        MainActivity.padForBars(root);
        web.loadUrl("https://" + HOST + "/song.html?dan=" + getIntent().getIntExtra(DAN, 6));
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** プレーヤーから YouTube へ移るリンクは、保護者が確かめてから外のアプリで開く。 */
    private void askToLeave(Uri uri) {
        int a = 12 + (int) (Math.random() * 7);
        int b = 3 + (int) (Math.random() * 6);
        int right = (int) (Math.random() * 3);
        String[] answers = new String[3];
        for (int i = 0; i < 3; i++) answers[i] = String.valueOf(a * b + (i - right) * a);
        new AlertDialog.Builder(this)
                .setTitle("おうちの方へ：YouTubeを開きますか？ " + a + " × " + b + " ＝ ？")
                .setItems(answers, (d, i) -> {
                    if (i != right) return;
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException ignored) {
                        // 開けるアプリがない端末では、この画面に残る
                    }
                })
                .setNegativeButton("もどる", null)
                .show();
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!HOST.equals(uri.getHost())) return null;
            String name = uri.getLastPathSegment();
            String type = "song.html".equals(name) ? "text/html"
                    : "song.js".equals(name) ? "text/javascript"
                    : "rounded.ttf".equals(name) ? "font/ttf" : null;
            if (type != null) {
                try {
                    return new WebResourceResponse(type, "utf-8", getAssets().open(name));
                } catch (IOException e) {
                    throw new IllegalStateException(e);
                }
            }
            // このホストは実在を当てにしない。ほかの名前は外へ取りに行かせない
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), null);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if ("kuku".equals(uri.getScheme())) {
                finish();
                return true;
            }
            if (!request.isForMainFrame()) return false;
            if ("https".equals(uri.getScheme())) askToLeave(uri);
            return true;
        }
    }
}
