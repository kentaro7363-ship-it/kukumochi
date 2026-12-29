package com.kukumochi.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;

import java.util.Locale;

/** ゲーム本体は assets の HTML/JS。ここはセーブ・読み上げ・聞き取り・戻るボタンだけを受け持つ。 */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean canSpeak;
    private Voice voice;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(0xFF, 0xEE, 0xF0));
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setTextZoom(100);
        // ゲーム本体は assets だけで動く。インターネットを使うのは SongActivity だけ
        web.getSettings().setBlockNetworkLoads(true);
        web.addJavascriptInterface(new Bridge(), "Native");
        voice = new Voice(this, e -> web.evaluateJavascript("window.onVoice&&onVoice(" + e + ")", null));
        root.addView(web);
        setContentView(root);
        padForBars(root);
        tts = new TextToSpeech(getApplicationContext(), status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) return;
            int r = tts.setLanguage(Locale.JAPAN);
            tts.setSpeechRate(0.95f);
            tts.setPitch(1.15f);
            canSpeak = r >= TextToSpeech.LANG_AVAILABLE;
        });
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Android 15 以降は画面の端まで描画されるので、バーとキーボードの分だけ内側に寄せる。 */
    static void padForBars(FrameLayout root) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets i = in.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }

    @Override
    protected void onPause() {
        voice.stop();
        web.evaluateJavascript("window.onPauseGame&&onPauseGame()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.onResumeGame&&onResumeGame()", null);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!window.onBack&&onBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        // 許可の画面が中断されたときは results が空になる
        if (request == Voice.REQUEST_MIC && results.length > 0) {
            voice.onPermission(results[0] == PackageManager.PERMISSION_GRANTED);
        }
    }

    private class Bridge {
        private final SharedPreferences sp = getSharedPreferences("save", MODE_PRIVATE);

        @JavascriptInterface
        public String load() {
            return sp.getString("now", "");
        }

        @JavascriptInterface
        public String loadPrev() {
            return sp.getString("prev", "");
        }

        @JavascriptInterface
        public void save(String json) {
            sp.edit().putString("prev", load()).putString("now", json).commit();
        }

        @JavascriptInterface
        public void clear() {
            sp.edit().clear().commit();
        }

        @JavascriptInterface
        public boolean canSpeak() {
            return canSpeak;
        }

        @JavascriptInterface
        public void speak(String text) {
            if (canSpeak) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kuku");
        }

        @JavascriptInterface
        public void stop() {
            if (canSpeak) tts.stop();
        }

        @JavascriptInterface
        public void listen(String grammar) {
            runOnUiThread(() -> voice.listen(grammar));
        }

        @JavascriptInterface
        public void listenStop() {
            runOnUiThread(() -> voice.stop());
        }

        @JavascriptInterface
        public void song(int dan) {
            runOnUiThread(() -> startActivity(new Intent(MainActivity.this, SongActivity.class)
                    .putExtra(SongActivity.DAN, dan)));
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finishAndRemoveTask);
        }
    }
}
