package com.kukumochi.app;

import org.vosk.Model;
import org.vosk.Recognizer;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 録音（16kHz モノラル）から九九を聞き取る。Android に依存しないので、パソコンの上でも同じものを試せる。
 *
 * 大人の声で作られたモデルに子どもの高い声を通すため、雑音を減らしたあと、
 * そのまま・少し低く・もっと低くした 3 通りで聞き、それぞれの結果をすべて返す。
 */
class Ears {
    static final int RATE = 16000;
    /** 本当より低いサンプリング周波数だと伝えると、そのぶん低くゆっくりした声として扱われる。 */
    private static final int[] RATES = {16000, 14500, 12800};
    private static final Pattern TEXT = Pattern.compile("\"text\"\\s*:\\s*\"([^\"]*)\"");
    private static final int N = 512;
    private static final int HOP = 160;

    static {
        // ひらがなの文法を、端末の設定に関係なくそのまま渡す
        System.setProperty("jna.encoding", "UTF-8");
    }

    private final Model model;
    private final ExecutorService pool = Executors.newFixedThreadPool(RATES.length);

    Ears(String modelDir) throws IOException {
        model = new Model(modelDir);
    }

    /** grammar は聞こえうる言い方の JSON 配列。 */
    List<String> hear(short[] pcm, String grammar) throws IOException {
        short[] clean = clean(pcm);
        List<Future<String>> jobs = new ArrayList<>();
        for (int rate : RATES) jobs.add(pool.submit(() -> decode(clean, rate, grammar)));
        Set<String> out = new LinkedHashSet<>();
        try {
            for (Future<String> job : jobs) {
                String text = job.get();
                if (!text.isEmpty()) out.add(text);
            }
        } catch (ExecutionException e) {
            throw new IOException(e.getCause());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException(e);
        }
        return new ArrayList<>(out);
    }

    private String decode(short[] pcm, int rate, String grammar) throws IOException {
        StringBuilder text = new StringBuilder();
        try (Recognizer r = new Recognizer(model, rate, grammar)) {
            for (int i = 0; i < pcm.length; i += 3200) {
                short[] part = Arrays.copyOfRange(pcm, i, Math.min(pcm.length, i + 3200));
                if (r.acceptWaveForm(part, part.length)) text.append(' ').append(text(r.getResult()));
            }
            text.append(' ').append(text(r.getFinalResult()));
        }
        return text.toString().trim().replaceAll(" +", " ");
    }

    private static String text(String json) {
        Matcher m = TEXT.matcher(json);
        return m.find() ? m.group(1) : "";
    }

    /** 周波数ごとに、静かなときの大きさを雑音とみなして差し引き、声の大きさをそろえる。 */
    static short[] clean(short[] pcm) {
        int frames = (pcm.length + N) / HOP;
        int bins = N / 2 + 1;
        double[] x = new double[frames * HOP + N];
        for (int i = 0; i < pcm.length; i++) x[i + N] = pcm[i] / 32768.0;
        double[] win = new double[N];
        for (int i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);

        double[][] re = new double[frames][N];
        double[][] im = new double[frames][N];
        double[][] power = new double[frames][bins];
        for (int f = 0; f < frames; f++) {
            for (int i = 0; i < N; i++) re[f][i] = x[f * HOP + i] * win[i];
            fft(re[f], im[f], false);
            for (int b = 0; b < bins; b++) power[f][b] = re[f][b] * re[f][b] + im[f][b] * im[f][b];
        }

        // 前後のコマとならした大きさと、その小さいほうから 2 割の値（＝雑音）
        double[][] smooth = new double[frames][bins];
        for (int f = 0; f < frames; f++) {
            for (int b = 0; b < bins; b++) {
                smooth[f][b] = (power[Math.max(0, f - 1)][b] + power[f][b] + power[Math.min(frames - 1, f + 1)][b]) / 3;
            }
        }
        // 先頭と末尾は無音を足した部分を含むので、雑音の見積もりには使わない
        int from = Math.min(4, frames / 4);
        int to = Math.max(from + 1, frames - 4);
        double[] noise = new double[bins];
        double[] column = new double[to - from];
        for (int b = 0; b < bins; b++) {
            for (int f = from; f < to; f++) column[f - from] = smooth[f][b];
            Arrays.sort(column);
            noise[b] = column[column.length / 5] * 1.5;
        }

        double[] y = new double[x.length];
        double[] weight = new double[x.length];
        double[] gain = new double[bins];
        for (int f = 0; f < frames; f++) {
            for (int b = 0; b < bins; b++) {
                gain[b] = Math.sqrt(Math.max(1 - 2 * noise[b] / Math.max(smooth[f][b], 1e-12), 0.0064));
            }
            for (int b = 0; b < bins; b++) {
                double g = (gain[Math.max(0, b - 1)] + gain[b] + gain[Math.min(bins - 1, b + 1)]) / 3;
                re[f][b] *= g;
                im[f][b] *= g;
                if (b > 0 && b < N / 2) {
                    re[f][N - b] *= g;
                    im[f][N - b] *= g;
                }
            }
            fft(re[f], im[f], true);
            for (int i = 0; i < N; i++) {
                y[f * HOP + i] += re[f][i] * win[i];
                weight[f * HOP + i] += win[i] * win[i];
            }
        }

        double peak = 1e-4;
        for (int i = 0; i < pcm.length; i++) {
            y[i + N] /= Math.max(weight[i + N], 1e-3);
            peak = Math.max(peak, Math.abs(y[i + N]));
        }
        double scale = 0.5 * 32767 / Math.max(peak, 0.005);
        short[] out = new short[pcm.length];
        for (int i = 0; i < out.length; i++) out[i] = (short) Math.round(y[i + N] * scale);
        return out;
    }

    private static void fft(double[] re, double[] im, boolean inverse) {
        int n = re.length;
        for (int i = 1, j = 0; i < n; i++) {
            int bit = n >> 1;
            for (; (j & bit) != 0; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i < j) {
                double t = re[i];
                re[i] = re[j];
                re[j] = t;
                t = im[i];
                im[i] = im[j];
                im[j] = t;
            }
        }
        for (int len = 2; len <= n; len <<= 1) {
            double angle = (inverse ? 2 : -2) * Math.PI / len;
            for (int k = 0; k < len / 2; k++) {
                double wr = Math.cos(angle * k);
                double wi = Math.sin(angle * k);
                for (int i = k; i < n; i += len) {
                    int j = i + len / 2;
                    double tr = re[j] * wr - im[j] * wi;
                    double ti = re[j] * wi + im[j] * wr;
                    re[j] = re[i] - tr;
                    im[j] = im[i] - ti;
                    re[i] += tr;
                    im[i] += ti;
                }
            }
        }
        if (inverse) {
            for (int i = 0; i < n; i++) {
                re[i] /= n;
                im[i] /= n;
            }
        }
    }
}
