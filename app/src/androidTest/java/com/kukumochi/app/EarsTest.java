package com.kukumochi.app;

import static org.junit.Assert.assertTrue;

import android.content.Context;

import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.List;

/** 子ども風に高くした合成音声（assets の wav）を、Android の上で本当に聞き取れるか。 */
public class EarsTest {
    private static final String GRAMMAR = "[\"ろく わ し じゅう はち\",\"ろく は し じゅう はち\","
            + "\"はっ く しち じゅう に\",\"ろく に じゅう に\",\"はち し さん じゅう に\"]";

    @Test
    public void hearsChildlikeVoice() throws IOException {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        Ears ears = new Ears(Voice.unpack(app).getPath());
        List<String> a = ears.hear(wav("68.wav"), GRAMMAR);
        assertTrue(a.toString(), a.contains("ろく わ し じゅう はち"));
        List<String> b = ears.hear(wav("89.wav"), GRAMMAR);
        assertTrue(b.toString(), b.contains("はっ く しち じゅう に"));
    }

    private static short[] wav(String name) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open(name)) {
            byte[] buffer = new byte[8192];
            for (int r; (r = in.read(buffer)) > 0; ) out.write(buffer, 0, r);
        }
        byte[] bytes = out.toByteArray();
        short[] pcm = new short[(bytes.length - 44) / 2];
        ByteBuffer.wrap(bytes, 44, pcm.length * 2).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(pcm);
        return pcm;
    }
}
