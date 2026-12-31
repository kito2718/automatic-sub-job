package com.pj101.shuttomeish.ui.screens

import androidx.camera.core.CameraSelector
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowUpward
import androidx.compose.material.icons.rounded.Radar
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.pj101.shuttomeish.feedback.FeedbackEffects
import com.pj101.shuttomeish.model.NearbyPeer
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.model.ReceivedCard
import com.pj101.shuttomeish.transport.CardTransport
import com.pj101.shuttomeish.ui.components.TradingCardView
import kotlinx.coroutines.launch

@Composable
fun ExchangeScreen(
    myCard: ProfileCard,
    peers: List<NearbyPeer>,
    statusMessage: String,
    hasCameraPermission: Boolean,
    hasNearbyPermissions: Boolean,
    onRequestPermissions: () -> Unit,
    onSendCard: (NearbyPeer, (Boolean, String) -> Unit) -> Unit,
    catchCardEvent: ReceivedCard?,
    onDismissCatchCard: () -> Unit,
    feedbackEffects: FeedbackEffects,
    onShowMessage: (String) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val demoPeer = remember {
        NearbyPeer(
            endpointId = CardTransport.DEMO_ENDPOINT_ID,
            displayName = "デモ相手",
            personalityType = "ENFP",
            quirkyLike = "練習用",
            isDemo = true,
        )
    }
    val allTargets = remember(peers) { peers + demoPeer }

    var selectedEndpointId by remember { mutableStateOf(CardTransport.DEMO_ENDPOINT_ID) }
    // Auto-select the first real peer when discovered while demo is selected
    LaunchedEffect(peers) {
        val currentIsValid = allTargets.any { it.endpointId == selectedEndpointId }
        if (!currentIsValid) {
            selectedEndpointId = allTargets.first().endpointId
        } else if (selectedEndpointId == CardTransport.DEMO_ENDPOINT_ID && peers.isNotEmpty()) {
            selectedEndpointId = peers.first().endpointId
        }
    }

    val selectedPeer = allTargets.firstOrNull { it.endpointId == selectedEndpointId } ?: demoPeer
    val latestPeer by rememberUpdatedState(selectedPeer)
    val latestOnSend by rememberUpdatedState(onSendCard)

    var isFlipped by remember { mutableStateOf(false) }
    var isLaunching by remember { mutableStateOf(false) }
    val latestIsLaunching by rememberUpdatedState(isLaunching)

    val offsetX = remember { Animatable(0f) }
    val offsetY = remember { Animatable(0f) }
    val cardScale = remember { Animatable(1f) }
    val cardAlpha = remember { Animatable(1f) }

    fun triggerLaunch() {
        if (latestIsLaunching) return
        val target = latestPeer
        isLaunching = true
        feedbackEffects.vibrateLaunch()
        feedbackEffects.playLaunchSound()

        scope.launch {
            launch { offsetY.animateTo(-1400f, tween(durationMillis = 300)) }
            launch { cardScale.animateTo(0.45f, tween(durationMillis = 300)) }
            launch { cardAlpha.animateTo(0f, tween(durationMillis = 280)) }

            latestOnSend(target) { ok, message ->
                onShowMessage(message)
                if (!ok) {
                    // Already reset below for quick retry
                }
            }

            kotlinx.coroutines.delay(340L)
            // Deal fresh card from bottom
            isFlipped = false
            offsetX.snapTo(0f)
            offsetY.snapTo(320f)
            cardScale.snapTo(0.86f)
            cardAlpha.snapTo(0f)
            launch { offsetY.animateTo(0f, spring(Spring.DampingRatioMediumBouncy, Spring.StiffnessLow)) }
            launch { cardScale.animateTo(1f, spring(Spring.DampingRatioMediumBouncy, Spring.StiffnessLow)) }
            launch { cardAlpha.animateTo(1f, tween(durationMillis = 220)) }
            kotlinx.coroutines.delay(240L)
            isLaunching = false
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Background: CameraX preview (AR-style) or sleek dark gradient fallback
        if (hasCameraPermission) {
            CameraBackdrop(modifier = Modifier.fillMaxSize())
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(
                                Color(0x99020617),
                                Color(0x22020617),
                                Color(0xAA020617),
                            ),
                        ),
                    ),
            )
        } else {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(
                                Color(0xFF0F172A),
                                Color(0xFF1E1B4B),
                                Color(0xFF020617),
                            ),
                        ),
                    ),
            )
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            // Top AR radar bar
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xCC0F172A),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, Color(0x447DD3FC), RoundedCornerShape(16.dp)),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Radar,
                                contentDescription = null,
                                tint = if (peers.isNotEmpty()) Color(0xFF34D399) else Color(0xFF7DD3FC),
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = statusMessage,
                                color = Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        if (!hasCameraPermission || !hasNearbyPermissions) {
                            Spacer(modifier = Modifier.width(8.dp))
                            Surface(
                                shape = RoundedCornerShape(999.dp),
                                color = Color(0xFF4F46E5),
                                modifier = Modifier.clickable { onRequestPermissions() },
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Security,
                                        contentDescription = null,
                                        tint = Color.White,
                                        modifier = Modifier.size(13.dp),
                                    )
                                    Text(
                                        text = "権限許可",
                                        color = Color.White,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                    }
                }

                // Target peer selector chips
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    allTargets.forEach { peer ->
                        val isSelected = peer.endpointId == selectedPeer.endpointId
                        val dotColor = when {
                            peer.isDemo -> Color(0xFFFBBF24)
                            peer.isConnected -> Color(0xFF22C55E)
                            else -> Color(0xFF38BDF8)
                        }
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = if (isSelected) Color(0xFF4F46E5) else Color(0xBB1E293B),
                            modifier = Modifier
                                .border(
                                    width = if (isSelected) 2.dp else 1.dp,
                                    color = if (isSelected) Color(0xFFA5B4FC) else Color(0x55FFFFFF),
                                    shape = RoundedCornerShape(999.dp),
                                )
                                .clickable { selectedEndpointId = peer.endpointId },
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(CircleShape)
                                        .background(dotColor),
                                )
                                Text(
                                    text = if (peer.isDemo) {
                                        "デモ相手(練習)"
                                    } else {
                                        "${peer.displayName} (${peer.personalityType})"
                                    },
                                    color = Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                )
                            }
                        }
                    }
                }
            }

            // Center swipeable trading card
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center,
            ) {
                TradingCardView(
                    card = myCard,
                    isFlipped = isFlipped,
                    onFlipToggle = { if (!isLaunching) isFlipped = !isFlipped },
                    modifier = Modifier
                        .fillMaxWidth(0.76f)
                        .graphicsLayer {
                            translationX = offsetX.value
                            translationY = offsetY.value
                            scaleX = cardScale.value
                            scaleY = cardScale.value
                            alpha = cardAlpha.value
                            rotationZ = (offsetX.value / 45f).coerceIn(-16f, 16f)
                            rotationX = (-offsetY.value / 35f).coerceIn(-22f, 22f)
                            cameraDistance = 12f * density
                        }
                        .pointerInput(Unit) {
                            detectDragGestures(
                                onDragEnd = {
                                    if (!latestIsLaunching && offsetY.value < -190f) {
                                        triggerLaunch()
                                    } else {
                                        scope.launch {
                                            launch { offsetX.animateTo(0f, spring(Spring.DampingRatioMediumBouncy)) }
                                            launch { offsetY.animateTo(0f, spring(Spring.DampingRatioMediumBouncy)) }
                                        }
                                    }
                                },
                                onDragCancel = {
                                    scope.launch {
                                        launch { offsetX.animateTo(0f, spring(Spring.DampingRatioMediumBouncy)) }
                                        launch { offsetY.animateTo(0f, spring(Spring.DampingRatioMediumBouncy)) }
                                    }
                                },
                                onDrag = { change, dragAmount ->
                                    if (latestIsLaunching) return@detectDragGestures
                                    change.consume()
                                    scope.launch {
                                        offsetX.snapTo(offsetX.value + dragAmount.x)
                                        offsetY.snapTo((offsetY.value + dragAmount.y).coerceAtMost(140f))
                                    }
                                },
                            )
                        },
                )
            }

            // Bottom hint & fallback launch button
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "上に向かってスワイプで「${selectedPeer.displayName}」へ飛ばす",
                    color = Color(0xFFE2E8F0),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                )
                Button(
                    onClick = { triggerLaunch() },
                    enabled = !isLaunching,
                    shape = RoundedCornerShape(999.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFEC4899),
                        contentColor = Color.White,
                    ),
                    modifier = Modifier.height(44.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.ArrowUpward,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "シュッと飛ばす",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        // Catch overlay dialog when a card arrives
        if (catchCardEvent != null) {
            CatchCardDialog(
                received = catchCardEvent,
                onDismiss = onDismissCatchCard,
            )
        }
    }
}

@Composable
private fun CatchCardDialog(
    received: ReceivedCard,
    onDismiss: () -> Unit,
) {
    var flipped by remember(received.card.id, received.receivedAtMillis) { mutableStateOf(false) }
    val enterOffsetY = remember(received.receivedAtMillis) { Animatable(-480f) }
    val enterScale = remember(received.receivedAtMillis) { Animatable(0.6f) }

    LaunchedEffect(received.receivedAtMillis) {
        launch { enterOffsetY.animateTo(0f, spring(Spring.DampingRatioMediumBouncy, Spring.StiffnessMediumLow)) }
        launch { enterScale.animateTo(1f, spring(Spring.DampingRatioMediumBouncy, Spring.StiffnessMediumLow)) }
    }

    Dialog(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .graphicsLayer {
                    translationY = enterOffsetY.value
                    scaleX = enterScale.value
                    scaleY = enterScale.value
                },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Surface(
                shape = RoundedCornerShape(999.dp),
                color = Color(0xFFF59E0B),
            ) {
                Text(
                    text = if (received.exchangeCount > 1) {
                        "パシッ! 再会 ${received.exchangeCount}回目(情報更新)"
                    } else {
                        "パシッ! カードを受け取りました"
                    },
                    color = Color(0xFF1E1B4B),
                    fontSize = 12.5.sp,
                    fontWeight = FontWeight.ExtraBold,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            TradingCardView(
                card = received.card,
                isFlipped = flipped,
                onFlipToggle = { flipped = !flipped },
                receivedAtMillis = received.receivedAtMillis,
                exchangeCount = received.exchangeCount,
                modifier = Modifier.fillMaxWidth(0.86f),
            )

            Spacer(modifier = Modifier.height(14.dp))

            Button(
                onClick = onDismiss,
                shape = RoundedCornerShape(999.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF38BDF8),
                    contentColor = Color(0xFF082F49),
                ),
            ) {
                Text(
                    text = "バインダーにしまう",
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 2.dp),
                )
            }
        }
    }
}

@Composable
private fun CameraBackdrop(modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val previewView = remember {
        PreviewView(context).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
    }

    DisposableEffect(lifecycleOwner) {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        val executor = ContextCompat.getMainExecutor(context)
        val listener = Runnable {
            runCatching {
                val provider = cameraProviderFuture.get()
                val preview = Preview.Builder().build().also {
                    it.surfaceProvider = previewView.surfaceProvider
                }
                provider.unbindAll()
                provider.bindToLifecycle(
                    lifecycleOwner,
                    CameraSelector.DEFAULT_BACK_CAMERA,
                    preview,
                )
            }
        }
        cameraProviderFuture.addListener(listener, executor)
        onDispose {
            runCatching {
                if (cameraProviderFuture.isDone) {
                    cameraProviderFuture.get().unbindAll()
                }
            }
        }
    }

    AndroidView(
        factory = { previewView },
        modifier = modifier,
    )
}
