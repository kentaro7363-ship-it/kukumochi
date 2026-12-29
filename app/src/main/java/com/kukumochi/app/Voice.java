package com.kukumochi.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/**
 * マイクから録音し、アプリに入っている九九専用の聞き取り（{@link Ears}）にかける。
 * 聞き取りは端末の中だけで行い、声を外へ送る処理はない（ネットを使うのは SongActivity だけ）。録音も保存しない。
 *
 * 声がとぎれたら、そこまでの聞き取りを partial として返す（合っていれば画面側がその場で止める）。
 * しばらく黙ったままか、時間切れのときに result を返して終わる。
 */
class Voice {
    static final int REQUEST_MIC = 7;
    private static final String TAG = "Voice";

    private static final int BLOCK = Ears.RATE / 10;
    /** ここから先の時間はすべて 0.1 秒単位。 */
    private static final int MAX = 120;
    private static final int NO_SPEECH = 70;
    private static final int PAUSE = 7;
    private static final int END = 25;
    private static final int MARGIN = 4;

    private final Activity activity;
    private final Consumer<JSONObject> send;
    private final ExecutorService recording = Executors.newSingleThreadExecutor();
    private final ExecutorService hearing = Executors.newSingleThreadExecutor();
    /** hearing の中だけで使う。 */
    private Ears ears;
    /** listen/stop のたびに変わる。古い録音は、これが変わったのを見て止まる。 */
    private volatile Object session;
    private String grammar;

    Voice(Activity activity, Consumer<JSONObject> send) {
        this.activity = activity;
        this.send = send;
    }

    void listen(String grammar) {
        this.grammar = grammar;
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_MIC);
            return;
        }
        Object s = new Object();
        session = s;
        // 初回はモデルの準備に数秒かかるので、録音しているあいだに済ませる
        hearing.execute(this::prepare);
        recording.execute(() -> record(s, grammar));
    }

    void onPermission(boolean granted) {
        if (granted) listen(grammar);
        else emit("denied", null);
    }

    void stop() {
        session = null;
    }

    @SuppressLint("MissingPermission") // listen() で確認ずみ
    private void record(Object s, String grammar) {
        if (session != s) return;
        int size = Math.max(BLOCK * 8, AudioRecord.getMinBufferSize(Ears.RATE,
                AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT));
        AudioRecord mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, Ears.RATE,
                AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, size);
        try {
            if (mic.getState() != AudioRecord.STATE_INITIALIZED) {
                finish(s, "err");
                return;
            }
            mic.startRecording();
            capture(s, mic, grammar);
        } catch (IllegalStateException e) {
            Log.w(TAG, "マイクを使えない", e);
            finish(s, "err");
        } finally {
            mic.release();
        }
    }

    private void capture(Object s, AudioRecord mic, String grammar) {
        short[] pcm = new short[MAX * BLOCK];
        double floor = Double.MAX_VALUE;
        int first = -1;
        int last = -1;
        int asked = -1;
        for (int n = 0; n < MAX; n++) {
            for (int got = 0; got < BLOCK; ) {
                int r = mic.read(pcm, n * BLOCK + got, BLOCK - got);
                if (r <= 0) {
                    finish(s, "err");
                    return;
                }
                got += r;
            }
            if (session != s) return;
            if (n == 0) emit("ready", null);

            double level = level(pcm, n * BLOCK);
            // 録音の出だしは無音のことがあるので、下限をつける
            floor = Math.max(40, Math.min(floor, level));
            boolean speech = level > Math.max(floor * 3, 200);
            emitLevel(level / floor);
            if (speech) {
                if (first < 0) first = n;
                last = n;
            }
            if (first < 0 && n + 1 >= NO_SPEECH) break;
            if (first >= 0 && n - last == PAUSE) {
                hear(s, cut(pcm, first, n), grammar, "partial");
                asked = last;
            }
            if (first >= 0 && n - last >= END) break;
        }
        // 声と雑音を区別できなかったときも、録音の全体を聞いてみる
        if (last >= 0 && asked == last) hearing.execute(() -> finish(s, "result"));
        else hear(s, first < 0 ? pcm.clone() : cut(pcm, first, MAX - 1), grammar, "result");
    }

    private static double level(short[] pcm, int from) {
        double sum = 0;
        for (int i = from; i < from + BLOCK; i++) sum += (double) pcm[i] * pcm[i];
        return Math.sqrt(sum / BLOCK);
    }

    private static short[] cut(short[] pcm, int first, int last) {
        return Arrays.copyOfRange(pcm, Math.max(0, first - MARGIN) * BLOCK, (last + 1) * BLOCK);
    }

    private void hear(Object s, short[] pcm, String grammar, String type) {
        hearing.execute(() -> {
            if (session != s) return;
            List<String> alts;
            try {
                prepare();
                if (ears == null) throw new IOException("聞き取りの準備ができていない");
                alts = ears.hear(pcm, grammar);
            } catch (IOException e) {
                Log.e(TAG, "聞き取りに失敗", e);
                finish(s, "err");
                return;
            }
            if (session != s) return;
            if (type.equals("result")) session = null;
            emit(type, alts);
        });
    }

    private void finish(Object s, String type) {
        if (session != s) return;
        session = null;
        emit(type, null);
    }

    private void prepare() {
        if (ears != null) return;
        try {
            ears = new Ears(unpack(activity).getPath());
        } catch (IOException e) {
            Log.e(TAG, "モデルを読みこめない", e);
        }
    }

    /**
     * モデルはファイルとして置かないと読めないので、最初に 1 度だけ取り出す。
     * セーブデータのバックアップを圧迫しないよう、バックアップされない場所に置く。
     */
    static File unpack(Context context) throws IOException {
        File dir = new File(context.getNoBackupFilesDir(), "vosk-ja-0.22");
        File done = new File(dir, "done");
        if (!done.exists()) {
            copy(context.getAssets(), "vosk", dir);
            if (!done.createNewFile()) throw new IOException("目印を作れない");
        }
        return dir;
    }

    private static void copy(AssetManager assets, String from, File to) throws IOException {
        String[] children = assets.list(from);
        if (children != null && children.length > 0) {
            if (!to.isDirectory() && !to.mkdirs()) throw new IOException("フォルダを作れない: " + to);
            for (String c : children) copy(assets, from + "/" + c, new File(to, c));
            return;
        }
        try (InputStream in = assets.open(from); OutputStream out = new FileOutputStream(to)) {
            byte[] buffer = new byte[1 << 16];
            for (int r; (r = in.read(buffer)) > 0; ) out.write(buffer, 0, r);
        }
    }

    private void emitLevel(double ratio) {
        try {
            send(new JSONObject().put("t", "rms").put("v", Math.min(10, Math.round(ratio))));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void emit(String type, List<String> alts) {
        try {
            send(new JSONObject().put("t", type).put("alts", new JSONArray(alts == null ? new ArrayList<>() : alts)));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void send(JSONObject o) {
        activity.runOnUiThread(() -> send.accept(o));
    }
}
