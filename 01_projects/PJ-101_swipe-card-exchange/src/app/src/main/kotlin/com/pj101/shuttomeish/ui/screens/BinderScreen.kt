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

@Composable
fun BinderScreen(
    receivedCards: List<ReceivedCard>,
) {
    var inspectingCard by remember { mutableStateOf<ReceivedCard?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0B1020))
            .padding(horizontal = 16.dp, vertical = 14.dp),
    ) {
        Text(
            text = "マイバインダー (${receivedCards.size}枚)",
            color = Color.White,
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
                        tint = Color(0xFF475569),
                        modifier = Modifier.size(56.dp),
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "まだ受け取ったカードがありません",
                        color = Color(0xFFCBD5E1),
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "「交換」タブでデモ相手または近くの相手と\nシュッと交換してみましょう!",
                        color = Color(0xFF64748B),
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
    val card = entry.card
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(Color(0xFF111827))
            .border(1.dp, Color(0xFF334155), RoundedCornerShape(16.dp))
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
                    .background(card.theme.surfaceColors.first()),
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
                    color = Color.White,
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
                    color = Color(0xFFCBD5E1),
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
                    color = Color(0xFF64748B),
                    fontSize = 10.5.sp,
                )
                if (entry.exchangeCount > 1) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = Color(0xFF065F46),
                    ) {
                        Text(
                            text = "再会 ${entry.exchangeCount}回",
                            color = Color(0xFFA7F3D0),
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
