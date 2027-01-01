package com.pj101.shuttomeish.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.FlipCameraAndroid
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pj101.shuttomeish.model.CardTheme
import com.pj101.shuttomeish.model.FACEBOOK_BASE_URL
import com.pj101.shuttomeish.model.INSTAGRAM_BASE_URL
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.model.normalizeSocialUrl
import com.pj101.shuttomeish.ui.theme.LocalShuttoPalette
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun TradingCardView(
    card: ProfileCard,
    isFlipped: Boolean,
    onFlipToggle: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
    receivedAtMillis: Long? = null,
    exchangeCount: Int? = null,
    enableTapToFlip: Boolean = true,
) {
    val palette = LocalShuttoPalette.current
    val rotation by animateFloatAsState(
        targetValue = if (isFlipped) 180f else 0f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioLowBouncy,
            stiffness = Spring.StiffnessMediumLow,
        ),
        label = "card_flip_rotation",
    )

    val borderBrush = Brush.linearGradient(
        colors = card.theme.borderColors,
        start = Offset.Zero,
        end = Offset(600f, 900f),
    )

    val cardShape = RoundedCornerShape(24.dp)
    val shadowTint = card.theme.badgeColor

    val clickModifier = if (enableTapToFlip && onFlipToggle != null) {
        Modifier.clickable { onFlipToggle() }
    } else {
        Modifier
    }

    Box(
        modifier = modifier
            .aspectRatio(0.69f)
            .graphicsLayer {
                rotationY = rotation
                cameraDistance = 12f * density
            }
            .shadow(
                elevation = if (palette.isDark) 10.dp else 14.dp,
                shape = cardShape,
                ambientColor = shadowTint,
                spotColor = shadowTint,
            )
            .clip(cardShape)
            .background(borderBrush)
            .padding(5.dp)
            .then(clickModifier),
    ) {
        if (rotation <= 90f) {
            TradingCardFront(card = card, isDark = palette.isDark)
        } else {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer { rotationY = 180f },
            ) {
                TradingCardBack(
                    card = card,
                    isDark = palette.isDark,
                    receivedAtMillis = receivedAtMillis,
                    exchangeCount = exchangeCount,
                )
            }
        }
    }
}

@Composable
private fun TradingCardFront(
    card: ProfileCard,
    isDark: Boolean,
) {
    val surfaceColors = if (isDark) {
        card.theme.surfaceColors
    } else {
        when (card.theme) {
            CardTheme.HOLO_PRISM -> listOf(Color(0xFFFFFFFF), Color(0xFFF5F3FF), Color(0xFFE0F2FE))
            CardTheme.CYBER_BLUE -> listOf(Color(0xFFFFFFFF), Color(0xFFECFEFF), Color(0xFFDBEAFE))
            CardTheme.SUNSET_GOLD -> listOf(Color(0xFFFFFFFF), Color(0xFFFFFBEB), Color(0xFFFFF1F2))
        }
    }
    val surfaceBrush = Brush.linearGradient(
        colors = surfaceColors,
        start = Offset.Zero,
        end = Offset(500f, 800f),
    )
    val sheenBrush = Brush.linearGradient(
        colors = listOf(
            Color.White.copy(alpha = if (isDark) 0.22f else 0.6f),
            Color.White.copy(alpha = if (isDark) 0.04f else 0.14f),
            Color.Transparent,
        ),
        start = Offset.Zero,
        end = Offset(480f, 420f),
    )

    val titleColor = if (isDark) Color.White else Color(0xFF0F172A)
    val subtitleColor = if (isDark) Color(0xFFCBD5E1) else Color(0xFF475569)
    val accentTextColor = if (isDark) card.theme.accentColor else card.theme.badgeColor
    val flavorBg = if (isDark) Color.Black.copy(alpha = 0.32f) else Color.White.copy(alpha = 0.9f)
    val flavorBorder = if (isDark) Color.White.copy(alpha = 0.22f) else card.theme.badgeColor.copy(alpha = 0.24f)
    val footerColor = if (isDark) Color.White.copy(alpha = 0.65f) else Color(0xFF64748B)

    Box(
        modifier = Modifier
            .fillMaxSize()
            .clip(RoundedCornerShape(20.dp))
            .background(surfaceBrush),
    ) {
        // Subtle holographic sheen overlay
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(sheenBrush),
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            // Top bar: Name & 16-type attribute badge
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = card.displayName,
                        color = titleColor,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (card.subtitle.isNotBlank()) {
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = card.subtitle,
                            color = subtitleColor,
                            fontSize = 12.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                Spacer(modifier = Modifier.width(8.dp))
                Surface(
                    shape = RoundedCornerShape(999.dp),
                    color = card.theme.badgeColor,
                ) {
                    Text(
                        text = card.personalityType,
                        color = Color.White,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    )
                }
            }

            // Center visual art frame with stylized initials
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .padding(vertical = 12.dp)
                    .clip(RoundedCornerShape(16.dp))
                    .background(
                        Brush.radialGradient(
                            colors = if (isDark) {
                                listOf(
                                    card.theme.borderColors.first().copy(alpha = 0.55f),
                                    Color(0xFF0F172A).copy(alpha = 0.72f),
                                )
                            } else {
                                listOf(
                                    card.theme.borderColors.first().copy(alpha = 0.24f),
                                    card.theme.borderColors.last().copy(alpha = 0.14f),
                                )
                            },
                        ),
                    )
                    .border(
                        width = 1.5.dp,
                        color = if (isDark) {
                            Color.White.copy(alpha = 0.35f)
                        } else {
                            Color.White.copy(alpha = 0.9f)
                        },
                        shape = RoundedCornerShape(16.dp),
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        modifier = Modifier
                            .size(80.dp)
                            .clip(CircleShape)
                            .background(
                                if (isDark) {
                                    Color.White.copy(alpha = 0.14f)
                                } else {
                                    card.theme.badgeColor.copy(alpha = 0.9f)
                                },
                            )
                            .border(
                                2.dp,
                                if (isDark) card.theme.accentColor.copy(alpha = 0.8f) else Color.White,
                                CircleShape,
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = initialsOf(card.displayName),
                            color = Color.White,
                            fontSize = 28.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = null,
                            tint = accentTextColor,
                            modifier = Modifier.size(14.dp),
                        )
                        Text(
                            text = card.theme.displayName,
                            color = accentTextColor,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }

            // Flavor text box: quirky like/dislike
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(flavorBg)
                    .border(
                        width = 1.dp,
                        color = flavorBorder,
                        shape = RoundedCornerShape(12.dp),
                    )
                    .padding(horizontal = 12.dp, vertical = 10.dp),
            ) {
                Text(
                    text = "しょうもない好き / 嫌い",
                    color = accentTextColor,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (card.quirkyLike.isNotBlank()) {
                        "「${card.quirkyLike}」"
                    } else {
                        "「まだ発掘中...」"
                    },
                    color = titleColor,
                    fontSize = 13.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Footer
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    text = "FRONT / タップで裏返し",
                    color = footerColor,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Medium,
                )
                Icon(
                    imageVector = Icons.Rounded.FlipCameraAndroid,
                    contentDescription = "裏返す",
                    tint = footerColor,
                    modifier = Modifier.size(15.dp),
                )
            }
        }
    }
}

@Composable
private fun TradingCardBack(
    card: ProfileCard,
    isDark: Boolean,
    receivedAtMillis: Long?,
    exchangeCount: Int?,
) {
    val context = LocalContext.current
    val palette = LocalShuttoPalette.current
    val instaUrl = normalizeSocialUrl(card.instagramUrl, INSTAGRAM_BASE_URL)
    val fbUrl = normalizeSocialUrl(card.facebookUrl, FACEBOOK_BASE_URL)

    val bgColor = if (isDark) Color(0xFF0F172A) else Color(0xFFFFFFFF)
    val titleColor = if (isDark) Color.White else Color(0xFF0F172A)
    val subtitleColor = if (isDark) Color(0xFF94A3B8) else Color(0xFF64748B)
    val labelColor = if (isDark) Color(0xFF7DD3FC) else Color(0xFF4F46E5)
    val hookBg = if (isDark) Color(0xFF1E293B) else Color(0xFFF1F5F9)
    val hookBorder = if (isDark) Color(0xFF334155) else Color(0xFFCBD5E1)
    val hookTitle = if (isDark) Color(0xFFFDE047) else Color(0xFFB45309)
    val hookText = if (isDark) Color(0xFFE2E8F0) else Color(0xFF1E293B)
    val logBg = if (isDark) Color(0xFF020617) else Color(0xFFF8FAFC)
    val logText = if (isDark) Color(0xFFCBD5E1) else Color(0xFF475569)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .clip(RoundedCornerShape(20.dp))
            .background(bgColor)
            .padding(16.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Column {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "BACK / つながる先",
                    color = labelColor,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                )
                Surface(
                    shape = RoundedCornerShape(999.dp),
                    color = card.theme.badgeColor,
                ) {
                    Text(
                        text = card.personalityType,
                        color = Color.White,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = card.displayName,
                color = titleColor,
                fontSize = 19.sp,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (card.subtitle.isNotBlank()) {
                Text(
                    text = card.subtitle,
                    color = subtitleColor,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Direct-launch SNS buttons
            SocialJumpButton(
                label = if (instaUrl != null) "Instagram を開く" else "Instagram (未登録)",
                enabled = instaUrl != null,
                isDark = isDark,
                containerColor = Color(0xFFE1306C),
                onClick = { if (instaUrl != null) openExternalUrl(context, instaUrl) },
            )
            Spacer(modifier = Modifier.height(10.dp))
            SocialJumpButton(
                label = if (fbUrl != null) "Facebook を開く" else "Facebook (未登録)",
                enabled = fbUrl != null,
                isDark = isDark,
                containerColor = Color(0xFF1877F2),
                onClick = { if (fbUrl != null) openExternalUrl(context, fbUrl) },
            )
        }

        Column {
            // Conversation hook box
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(hookBg)
                    .border(1.dp, hookBorder, RoundedCornerShape(12.dp))
                    .padding(12.dp),
            ) {
                Text(
                    text = "会話の糸口",
                    color = hookTitle,
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Bold,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (card.quirkyLike.isNotBlank()) {
                        "「${card.quirkyLike}」"
                    } else {
                        "まだ偏愛メモが登録されていません"
                    },
                    color = hookText,
                    fontSize = 12.5.sp,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            if (receivedAtMillis != null || exchangeCount != null) {
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(logBg)
                        .border(1.dp, hookBorder.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Schedule,
                            contentDescription = null,
                            tint = subtitleColor,
                            modifier = Modifier.size(13.dp),
                        )
                        Text(
                            text = if (receivedAtMillis != null) {
                                formatTimestamp(receivedAtMillis)
                            } else {
                                "交換済み"
                            },
                            color = logText,
                            fontSize = 10.5.sp,
                        )
                    }
                    if (exchangeCount != null) {
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = palette.reunionContainer,
                        ) {
                            Text(
                                text = "再会 ${exchangeCount}回",
                                color = palette.reunionText,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                            )
                        }
                    }
                }
            } else {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "ShuttoMeish v0.02",
                    color = subtitleColor,
                    fontSize = 10.sp,
                    textAlign = TextAlign.End,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

@Composable
private fun SocialJumpButton(
    label: String,
    enabled: Boolean,
    isDark: Boolean,
    containerColor: Color,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = containerColor,
            contentColor = Color.White,
            disabledContainerColor = if (isDark) Color(0xFF1E293B) else Color(0xFFE2E8F0),
            disabledContentColor = if (isDark) Color(0xFF64748B) else Color(0xFF94A3B8),
        ),
        modifier = Modifier
            .fillMaxWidth()
            .height(44.dp),
    ) {
        Text(
            text = label,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.weight(1f),
        )
        Icon(
            imageVector = Icons.AutoMirrored.Rounded.OpenInNew,
            contentDescription = null,
            modifier = Modifier.size(16.dp),
        )
    }
}

private fun openExternalUrl(context: Context, url: String) {
    runCatching {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
        context.startActivity(intent)
    }.onFailure {
        Toast.makeText(context, "リンクを開けませんでした: $url", Toast.LENGTH_SHORT).show()
    }
}

private fun initialsOf(name: String): String {
    val clean = name.trim()
    if (clean.isEmpty()) return "?"
    return clean.take(2)
}

fun formatTimestamp(millis: Long): String {
    val formatter = SimpleDateFormat("yyyy/MM/dd HH:mm", Locale.JAPAN)
    return formatter.format(Date(millis))
}
