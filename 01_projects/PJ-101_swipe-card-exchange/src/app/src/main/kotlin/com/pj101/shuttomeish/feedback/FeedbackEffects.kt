package com.pj101.shuttomeish.feedback

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * Provides safe haptics and lightweight crisp tones for card launch and catch moments.
 */
class FeedbackEffects(context: Context) {
    private val appContext = context.applicationContext

    private val vibrator: Vibrator? by lazy {
        runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val manager = appContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                manager?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
        }.getOrNull()
    }

    fun vibrateLaunch() {
        runCatching {
            val vib = vibrator ?: return
            if (!vib.hasVibrator()) return
            val effect = VibrationEffect.createWaveform(
                longArrayOf(0, 22, 18, 35),
                intArrayOf(0, 140, 0, 255),
                -1,
            )
            vib.vibrate(effect)
        }
    }

    fun vibrateCatch() {
        runCatching {
            val vib = vibrator ?: return
            if (!vib.hasVibrator()) return
            val effect = VibrationEffect.createOneShot(90L, VibrationEffect.DEFAULT_AMPLITUDE)
            vib.vibrate(effect)
        }
    }

    fun playLaunchSound() {
        playTone(ToneGenerator.TONE_PROP_ACK, 90)
    }

    fun playCatchSound() {
        playTone(ToneGenerator.TONE_PROP_BEEP2, 140)
    }

    private fun playTone(toneType: Int, durationMs: Int) {
        Thread {
            runCatching {
                val tg = ToneGenerator(AudioManager.STREAM_MUSIC, 65)
                tg.startTone(toneType, durationMs)
                Thread.sleep((durationMs + 80).toLong())
                tg.release()
            }
        }.start()
    }
}
