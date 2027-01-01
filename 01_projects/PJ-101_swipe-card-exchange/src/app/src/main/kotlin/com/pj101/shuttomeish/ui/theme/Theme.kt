package com.pj101.shuttomeish.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

@Immutable
data class ShuttoPalette(
    val isDark: Boolean,
    val canvasTop: Color,
    val canvasMid: Color,
    val canvasBottom: Color,
    val glowA: Color,
    val glowB: Color,
    val frostedBar: Color,
    val frostedChip: Color,
    val subtleBorder: Color,
    val liveDot: Color,
    val demoDot: Color,
    val actionButton: Color,
    val onActionButton: Color,
    val reunionContainer: Color,
    val reunionText: Color,
    val catchBadgeBg: Color,
    val catchBadgeText: Color,
)

private val LightShuttoPalette = ShuttoPalette(
    isDark = false,
    canvasTop = Color(0xFFF8FAFC),
    canvasMid = Color(0xFFEEF2FF),
    canvasBottom = Color(0xFFFCE7F3),
    glowA = Color(0x44818CF8),
    glowB = Color(0x38F472B6),
    frostedBar = Color(0xE6FFFFFF),
    frostedChip = Color(0xF0FFFFFF),
    subtleBorder = Color(0xFFCBD5E1),
    liveDot = Color(0xFF10B981),
    demoDot = Color(0xFFF59E0B),
    actionButton = Color(0xFFEC4899),
    onActionButton = Color(0xFFFFFFFF),
    reunionContainer = Color(0xFFD1FAE5),
    reunionText = Color(0xFF065F46),
    catchBadgeBg = Color(0xFFF59E0B),
    catchBadgeText = Color(0xFF1E1B4B),
)

private val DarkShuttoPalette = ShuttoPalette(
    isDark = true,
    canvasTop = Color(0xFF0B1020),
    canvasMid = Color(0xFF1E1B4B),
    canvasBottom = Color(0xFF020617),
    glowA = Color(0x336366F1),
    glowB = Color(0x2838BDF8),
    frostedBar = Color(0xCC0F172A),
    frostedChip = Color(0xBB1E293B),
    subtleBorder = Color(0xFF334155),
    liveDot = Color(0xFF34D399),
    demoDot = Color(0xFFFDE047),
    actionButton = Color(0xFFF472B6),
    onActionButton = Color(0xFF500724),
    reunionContainer = Color(0xFF065F46),
    reunionText = Color(0xFFA7F3D0),
    catchBadgeBg = Color(0xFFF59E0B),
    catchBadgeText = Color(0xFF1E1B4B),
)

val LocalShuttoPalette = staticCompositionLocalOf { LightShuttoPalette }

private val ShuttoLightColorScheme = lightColorScheme(
    primary = Color(0xFF4F46E5),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFE0E7FF),
    onPrimaryContainer = Color(0xFF312E81),
    secondary = Color(0xFFEC4899),
    onSecondary = Color(0xFFFFFFFF),
    tertiary = Color(0xFFF59E0B),
    background = Color(0xFFF8FAFC),
    onBackground = Color(0xFF0F172A),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFF1F5F9),
    onSurfaceVariant = Color(0xFF475569),
    outline = Color(0xFFCBD5E1),
)

private val ShuttoDarkColorScheme = darkColorScheme(
    primary = Color(0xFF7DD3FC),
    onPrimary = Color(0xFF082F49),
    primaryContainer = Color(0xFF312E81),
    onPrimaryContainer = Color(0xFFE0E7FF),
    secondary = Color(0xFFF472B6),
    onSecondary = Color(0xFF500724),
    tertiary = Color(0xFFFDE047),
    background = Color(0xFF0B1020),
    onBackground = Color(0xFFF8FAFC),
    surface = Color(0xFF111827),
    onSurface = Color(0xFFF8FAFC),
    surfaceVariant = Color(0xFF1E293B),
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = Color(0xFF334155),
)

@Composable
fun ShuttoMeishTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    val palette = if (darkTheme) DarkShuttoPalette else LightShuttoPalette
    val colorScheme = if (darkTheme) ShuttoDarkColorScheme else ShuttoLightColorScheme

    CompositionLocalProvider(LocalShuttoPalette provides palette) {
        MaterialTheme(
            colorScheme = colorScheme,
            content = content,
        )
    }
}
