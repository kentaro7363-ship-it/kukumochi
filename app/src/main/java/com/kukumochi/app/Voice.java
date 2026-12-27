package com.kukumochi.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.Consumer;

/**
 * 声の聞き取り。まず端末内だけで動く認識器（createOnDeviceSpeechRecognizer）を使う。
 * 端末の外に音声が送られうる通常の認識器は、保護者が設定で許可したとき（net=true）だけ使う。
 */
class Voice implements RecognitionListener {
    static final int REQUEST_MIC = 7;

    private final Activity activity;
    private final Consumer<JSONObject> send;
    private SpeechRecognizer recognizer;
    private boolean net;
    private boolean onDevice;
    private String[] hints = {};

    Voice(Activity activity, Consumer<JSONObject> send) {
        this.activity = activity;
        this.send = send;
    }

    void listen(boolean net, String[] hints) {
        this.net = net;
        this.hints = hints;
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_MIC);
            return;
        }
        if (hasOnDevice()) start(true);
        else if (net && SpeechRecognizer.isRecognitionAvailable(activity)) start(false);
        else need("none");
    }

    void onPermission(boolean granted) {
        if (granted) listen(net, hints);
        else emit("denied", null, null);
    }

    void stop() {
        if (recognizer == null) return;
        recognizer.destroy();
        recognizer = null;
    }

    /** 端末内で使う日本語の音声データを入れる（Android 13 以上）。 */
    void download() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || !hasOnDevice()) return;
        stop();
        recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity);
        recognizer.triggerModelDownload(intent());
    }

    private boolean hasOnDevice() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                && SpeechRecognizer.isOnDeviceRecognitionAvailable(activity);
    }

    @SuppressLint("NewApi") // device=true は hasOnDevice() のときだけ
    private void start(boolean device) {
        stop();
        onDevice = device;
        recognizer = device ? SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
                : SpeechRecognizer.createSpeechRecognizer(activity);
        recognizer.setRecognitionListener(this);
        recognizer.startListening(intent());
    }

    private Intent intent() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ja-JP")
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 10)
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, activity.getPackageName())
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
                .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            i.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, new ArrayList<>(Arrays.asList(hints)));
        }
        return i;
    }

    private void need(String why) {
        JSONObject o = new JSONObject();
        try {
            o.put("t", "need").put("why", why)
                    .put("dl", Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && hasOnDevice())
                    .put("online", SpeechRecognizer.isRecognitionAvailable(activity));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        send.accept(o);
    }

    private void emit(String type, List<String> alts, Integer code) {
        JSONObject o = new JSONObject();
        try {
            o.put("t", type).put("device", onDevice);
            if (alts != null) o.put("alts", new JSONArray(alts));
            if (code != null) o.put("code", code);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        send.accept(o);
    }

    private static List<String> texts(Bundle b) {
        List<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return l == null ? new ArrayList<>() : l;
    }

    @Override
    public void onReadyForSpeech(Bundle params) {
        emit("ready", null, null);
    }

    @Override
    public void onPartialResults(Bundle b) {
        emit("partial", texts(b), null);
    }

    @Override
    public void onResults(Bundle b) {
        emit("result", texts(b), null);
    }

    @Override
    public void onEndOfSpeech() {
        emit("end", null, null);
    }

    @Override
    public void onError(int code) {
        // 日本語の音声データが端末にないとき
        if (onDevice && (code == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
                || code == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE)) {
            if (net && SpeechRecognizer.isRecognitionAvailable(activity)) start(false);
            else need("lang");
            return;
        }
        emit("err", null, code);
    }

    @Override
    public void onBeginningOfSpeech() {
    }

    @Override
    public void onRmsChanged(float rms) {
    }

    @Override
    public void onBufferReceived(byte[] buffer) {
    }

    @Override
    public void onEvent(int type, Bundle params) {
    }
}
