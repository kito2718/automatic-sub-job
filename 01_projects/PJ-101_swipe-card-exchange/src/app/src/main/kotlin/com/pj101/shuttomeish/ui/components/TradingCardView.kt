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
import com.pj101.shuttomeish.model.FACEBOOK_BASE_URL
import com.pj101.shuttomeish.model.INSTAGRAM_BASE_URL
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.model.normalizeSocialUrl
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
            .clip(RoundedCornerShape(24.dp))
            .background(borderBrush)
            .padding(5.dp)
            .then(clickModifier),
    ) {
        if (rotation <= 90f) {
            TradingCardFront(card = card)
        } else {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer { rotationY = 180f },
            ) {
                TradingCardBack(
                    card = card,
                    receivedAtMillis = receivedAtMillis,
                    exchangeCount = exchangeCount,
                )
            }
        }
    }
}

@Composable
private fun TradingCardFront(card: ProfileCard) {
    val surfaceBrush = Brush.linearGradient(
        colors = card.theme.surfaceColors,
        start = Offset.Zero,
        end = Offset(500f, 800f),
    )
    val sheenBrush = Brush.linearGradient(
        colors = listOf(
            Color.White.copy(alpha = 0.22f),
            Color.White.copy(alpha = 0.04f),
            Color.Transparent,
        ),
        start = Offset.Zero,
        end = Offset(480f, 420f),
    )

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
                        color = Color.White,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (card.subtitle.isNotBlank()) {
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = card.subtitle,
                            color = Color(0xFFCBD5E1),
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
                            colors = listOf(
                                card.theme.borderColors.first().copy(alpha = 0.55f),
                                Color(0xFF0F172A).copy(alpha = 0.72f),
                            ),
                        ),
                    )
                    .border(
                        width = 1.5.dp,
                        color = Color.White.copy(alpha = 0.35f),
                        shape = RoundedCornerShape(16.dp),
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        modifier = Modifier
                            .size(80.dp)
                            .clip(CircleShape)
                            .background(Color.White.copy(alpha = 0.14f))
                            .border(2.dp, card.theme.accentColor.copy(alpha = 0.8f), CircleShape),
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
                            tint = card.theme.accentColor,
                            modifier = Modifier.size(14.dp),
                        )
                        Text(
                            text = card.theme.displayName,
                            color = card.theme.accentColor,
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
                    .background(Color.Black.copy(alpha = 0.32f))
                    .border(
                        width = 1.dp,
                        color = Color.White.copy(alpha = 0.22f),
                        shape = RoundedCornerShape(12.dp),
                    )
                    .padding(horizontal = 12.dp, vertical = 10.dp),
            ) {
                Text(
                    text = "しょうもない好き / 嫌い",
                    color = card.theme.accentColor,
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
                    color = Color.White,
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
                    color = Color.White.copy(alpha = 0.65f),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Medium,
                )
                Icon(
                    imageVector = Icons.Rounded.FlipCameraAndroid,
                    contentDescription = "裏返す",
                    tint = Color.White.copy(alpha = 0.72f),
                    modifier = Modifier.size(15.dp),
                )
            }
        }
    }
}

@Composable
private fun TradingCardBack(
    card: ProfileCard,
    receivedAtMillis: Long?,
    exchangeCount: Int?,
) {
    val context = LocalContext.current
    val instaUrl = normalizeSocialUrl(card.instagramUrl, INSTAGRAM_BASE_URL)
    val fbUrl = normalizeSocialUrl(card.facebookUrl, FACEBOOK_BASE_URL)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .clip(RoundedCornerShape(20.dp))
            .background(Color(0xFF0F172A))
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
                    color = Color(0xFF7DD3FC),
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
                color = Color.White,
                fontSize = 19.sp,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (card.subtitle.isNotBlank()) {
                Text(
                    text = card.subtitle,
                    color = Color(0xFF94A3B8),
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
                containerColor = Color(0xFFE1306C),
                onClick = { if (instaUrl != null) openExternalUrl(context, instaUrl) },
            )
            Spacer(modifier = Modifier.height(10.dp))
            SocialJumpButton(
                label = if (fbUrl != null) "Facebook を開く" else "Facebook (未登録)",
                enabled = fbUrl != null,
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
                    .background(Color(0xFF1E293B))
                    .border(1.dp, Color(0xFF334155), RoundedCornerShape(12.dp))
                    .padding(12.dp),
            ) {
                Text(
                    text = "会話の糸口",
                    color = Color(0xFFFDE047),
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
                    color = Color(0xFFE2E8F0),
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
                        .background(Color(0xFF020617))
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
                            tint = Color(0xFF94A3B8),
                            modifier = Modifier.size(13.dp),
                        )
                        Text(
                            text = if (receivedAtMillis != null) {
                                formatTimestamp(receivedAtMillis)
                            } else {
                                "交換済み"
                            },
                            color = Color(0xFFCBD5E1),
                            fontSize = 10.5.sp,
                        )
                    }
                    if (exchangeCount != null) {
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = Color(0xFF065F46),
                        ) {
                            Text(
                                text = "再会 ${exchangeCount}回",
                                color = Color(0xFFA7F3D0),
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
                    text = "ShuttoMeish v0.01",
                    color = Color(0xFF475569),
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
            disabledContainerColor = Color(0xFF1E293B),
            disabledContentColor = Color(0xFF64748B),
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
