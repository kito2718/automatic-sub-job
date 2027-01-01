package com.pj101.shuttomeish.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.pj101.shuttomeish.model.ReceivedCard
import com.pj101.shuttomeish.ui.components.TradingCardView
import com.pj101.shuttomeish.ui.components.formatTimestamp
import com.pj101.shuttomeish.ui.theme.LocalShuttoPalette

@Composable
fun BinderScreen(
    receivedCards: List<ReceivedCard>,
) {
    val colorScheme = MaterialTheme.colorScheme
    var inspectingCard by remember { mutableStateOf<ReceivedCard?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colorScheme.background)
            .padding(horizontal = 16.dp, vertical = 14.dp),
    ) {
        Text(
            text = "マイバインダー (${receivedCards.size}枚)",
            color = colorScheme.onBackground,
            fontSize = 18.sp,
            fontWeight = FontWeight.ExtraBold,
        )
        Spacer(modifier = Modifier.height(12.dp))

        if (receivedCards.isEmpty()) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = Icons.Rounded.Style,
                        contentDescription = null,
                        tint = colorScheme.onSurfaceVariant.copy(alpha = 0.55f),
                        modifier = Modifier.size(56.dp),
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "まだ受け取ったカードがありません",
                        color = colorScheme.onBackground,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "「交換」タブでデモ相手または近くの相手と\nシュッと交換してみましょう!",
                        color = colorScheme.onSurfaceVariant,
                        fontSize = 12.5.sp,
                    )
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(receivedCards, key = { it.card.id }) { entry ->
                    BinderCardRow(
                        entry = entry,
                        onClick = { inspectingCard = entry },
                    )
                }
            }
        }
    }

    val selected = inspectingCard
    if (selected != null) {
        var flipped by remember(selected.card.id) { mutableStateOf(false) }
        Dialog(onDismissRequest = { inspectingCard = null }) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                TradingCardView(
                    card = selected.card,
                    isFlipped = flipped,
                    onFlipToggle = { flipped = !flipped },
                    receivedAtMillis = selected.receivedAtMillis,
                    exchangeCount = selected.exchangeCount,
                    modifier = Modifier.fillMaxWidth(0.86f),
                )
                Spacer(modifier = Modifier.height(12.dp))
                Button(onClick = { inspectingCard = null }) {
                    Text("閉じる")
                }
            }
        }
    }
}

@Composable
private fun BinderCardRow(
    entry: ReceivedCard,
    onClick: () -> Unit,
) {
    val colorScheme = MaterialTheme.colorScheme
    val palette = LocalShuttoPalette.current
    val card = entry.card
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(colorScheme.surface)
            .border(1.dp, palette.subtleBorder, RoundedCornerShape(16.dp))
            .clickable { onClick() }
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Mini foil thumbnail
        Box(
            modifier = Modifier
                .size(width = 48.dp, height = 66.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Brush.linearGradient(card.theme.borderColors))
                .padding(3.dp),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clip(RoundedCornerShape(7.dp))
                    .background(card.theme.badgeColor),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = card.displayName.take(1),
                    color = Color.White,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        }

        Column(modifier = Modifier.weight(1f)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    text = card.displayName,
                    color = colorScheme.onSurface,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f, fill = false),
                )
                Surface(
                    shape = RoundedCornerShape(999.dp),
                    color = card.theme.badgeColor,
                ) {
                    Text(
                        text = card.personalityType,
                        color = Color.White,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                    )
                }
            }
            if (card.quirkyLike.isNotBlank()) {
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = "「${card.quirkyLike}」",
                    color = colorScheme.onSurfaceVariant,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Spacer(modifier = Modifier.height(4.dp))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = formatTimestamp(entry.receivedAtMillis),
                    color = colorScheme.onSurfaceVariant.copy(alpha = 0.78f),
                    fontSize = 10.5.sp,
                )
                if (entry.exchangeCount > 1) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.reunionContainer,
                    ) {
                        Text(
                            text = "再会 ${entry.exchangeCount}回",
                            color = palette.reunionText,
                            fontSize = 9.5.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.dp),
                        )
                    }
                }
            }
        }
    }
}
