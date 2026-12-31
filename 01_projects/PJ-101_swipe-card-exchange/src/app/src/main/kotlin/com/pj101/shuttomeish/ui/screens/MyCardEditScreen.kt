package com.pj101.shuttomeish.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pj101.shuttomeish.model.CardTheme
import com.pj101.shuttomeish.model.PERSONALITY_TYPES
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.ui.components.TradingCardView

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MyCardEditScreen(
    myCard: ProfileCard,
    onSave: (ProfileCard) -> Unit,
) {
    var displayName by remember(myCard.id) { mutableStateOf(myCard.displayName) }
    var subtitle by remember(myCard.id) { mutableStateOf(myCard.subtitle) }
    var personalityType by remember(myCard.id) { mutableStateOf(myCard.personalityType) }
    var quirkyLike by remember(myCard.id) { mutableStateOf(myCard.quirkyLike) }
    var instagramUrl by remember(myCard.id) { mutableStateOf(myCard.instagramUrl) }
    var facebookUrl by remember(myCard.id) { mutableStateOf(myCard.facebookUrl) }
    var theme by remember(myCard.id) { mutableStateOf(myCard.theme) }

    var previewFlipped by remember { mutableStateOf(false) }
    var typeMenuExpanded by remember { mutableStateOf(false) }

    val draft = ProfileCard(
        id = myCard.id,
        displayName = displayName.ifBlank { "ななし" },
        subtitle = subtitle,
        personalityType = personalityType,
        quirkyLike = quirkyLike,
        instagramUrl = instagramUrl,
        facebookUrl = facebookUrl,
        theme = theme,
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0B1020))
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "マイカード編集",
            color = Color.White,
            fontSize = 18.sp,
            fontWeight = FontWeight.ExtraBold,
            modifier = Modifier.fillMaxWidth(),
        )

        // Live trading-card preview
        TradingCardView(
            card = draft,
            isFlipped = previewFlipped,
            onFlipToggle = { previewFlipped = !previewFlipped },
            modifier = Modifier.fillMaxWidth(0.56f),
        )

        // Card theme picker
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            CardTheme.entries.forEach { option ->
                val selected = option == theme
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (selected) Color(0xFF312E81) else Color(0xFF1E293B),
                    modifier = Modifier
                        .border(
                            width = if (selected) 2.dp else 1.dp,
                            color = if (selected) option.accentColor else Color(0xFF334155),
                            shape = RoundedCornerShape(12.dp),
                        )
                        .clickable { theme = option },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(16.dp)
                                .clip(RoundedCornerShape(5.dp))
                                .background(Brush.linearGradient(option.borderColors)),
                        )
                        Text(
                            text = option.displayName,
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        )
                    }
                }
            }
        }

        OutlinedTextField(
            value = displayName,
            onValueChange = { displayName = it },
            label = { Text("表示名") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        OutlinedTextField(
            value = subtitle,
            onValueChange = { subtitle = it },
            label = { Text("所属・ひとこと") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        // 16-type personality dropdown (avoiding trademarked label)
        ExposedDropdownMenuBox(
            expanded = typeMenuExpanded,
            onExpandedChange = { typeMenuExpanded = !typeMenuExpanded },
            modifier = Modifier.fillMaxWidth(),
        ) {
            OutlinedTextField(
                value = personalityType,
                onValueChange = {},
                readOnly = true,
                label = { Text("16タイプ性格") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = typeMenuExpanded) },
                modifier = Modifier
                    .menuAnchor(ExposedDropdownMenuAnchorType.PrimaryNotEditable)
                    .fillMaxWidth(),
            )
            ExposedDropdownMenu(
                expanded = typeMenuExpanded,
                onDismissRequest = { typeMenuExpanded = false },
            ) {
                PERSONALITY_TYPES.forEach { typeOption ->
                    DropdownMenuItem(
                        text = { Text(typeOption) },
                        onClick = {
                            personalityType = typeOption
                            typeMenuExpanded = false
                        },
                    )
                }
            }
        }

        OutlinedTextField(
            value = quirkyLike,
            onValueChange = { quirkyLike = it },
            label = { Text("しょうもない好き / 嫌い") },
            placeholder = { Text("例: 階段が好きらしい") },
            maxLines = 2,
            modifier = Modifier.fillMaxWidth(),
        )

        OutlinedTextField(
            value = instagramUrl,
            onValueChange = { instagramUrl = it },
            label = { Text("Instagram (@id または URL)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        OutlinedTextField(
            value = facebookUrl,
            onValueChange = { facebookUrl = it },
            label = { Text("Facebook (ID または URL)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        Button(
            onClick = { onSave(draft) },
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF38BDF8),
                contentColor = Color(0xFF082F49),
            ),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.Check,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
            )
            Spacer(modifier = Modifier.size(6.dp))
            Text(
                text = "保存する",
                fontSize = 15.sp,
                fontWeight = FontWeight.ExtraBold,
            )
        }

        Spacer(modifier = Modifier.height(12.dp))
    }
}
