package com.pj101.shuttomeish.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.CollectionsBookmark
import androidx.compose.material.icons.rounded.SwipeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.pj101.shuttomeish.data.CardRepository
import com.pj101.shuttomeish.feedback.FeedbackEffects
import com.pj101.shuttomeish.model.ReceivedCard
import com.pj101.shuttomeish.transport.NearbyConnectionsTransport
import com.pj101.shuttomeish.ui.screens.BinderScreen
import com.pj101.shuttomeish.ui.screens.ExchangeScreen
import com.pj101.shuttomeish.ui.screens.MyCardEditScreen
import com.pj101.shuttomeish.util.PermissionHelper
import kotlinx.coroutines.launch

private enum class AppTab(
    val label: String,
    val icon: ImageVector,
) {
    EXCHANGE("交換", Icons.Rounded.SwipeUp),
    BINDER("バインダー", Icons.Rounded.CollectionsBookmark),
    MY_CARD("マイカード", Icons.Rounded.Badge),
}

@Composable
fun ShuttoMeishApp() {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    val repository = remember { CardRepository(context) }
    val transport = remember { NearbyConnectionsTransport(context) }
    val feedbackEffects = remember { FeedbackEffects(context) }

    val myCard by repository.myCard.collectAsState()
    val receivedCards by repository.receivedCards.collectAsState()
    val peers by transport.peers.collectAsState()
    val statusMessage by transport.statusMessage.collectAsState()

    var currentTab by remember { mutableStateOf(AppTab.EXCHANGE) }
    var catchCardEvent by remember { mutableStateOf<ReceivedCard?>(null) }

    var hasCameraPermission by remember { mutableStateOf(PermissionHelper.hasCameraPermission(context)) }
    var hasNearbyPermissions by remember { mutableStateOf(PermissionHelper.hasAllNearbyPermissions(context)) }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) {
        hasCameraPermission = PermissionHelper.hasCameraPermission(context)
        hasNearbyPermissions = PermissionHelper.hasAllNearbyPermissions(context)
        if (hasNearbyPermissions) {
            transport.start(myCard)
        } else {
            scope.launch {
                snackbarHostState.showSnackbar("近接通信の権限がないため、デモ相手のみ利用できます")
            }
        }
    }

    // Collect incoming cards from P2P or demo peer
    LaunchedEffect(transport) {
        transport.incomingCards.collect { card ->
            val saved = repository.saveReceivedCard(card)
            feedbackEffects.vibrateCatch()
            feedbackEffects.playCatchSound()
            catchCardEvent = saved
        }
    }

    // Start / stop transport cleanly with lifecycle
    DisposableEffect(lifecycleOwner, hasNearbyPermissions) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_START -> {
                    hasCameraPermission = PermissionHelper.hasCameraPermission(context)
                    hasNearbyPermissions = PermissionHelper.hasAllNearbyPermissions(context)
                    if (hasNearbyPermissions) {
                        transport.start(repository.myCard.value)
                    }
                }
                Lifecycle.Event.ON_STOP -> {
                    transport.stop()
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        if (hasNearbyPermissions) {
            transport.start(repository.myCard.value)
        }
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            transport.stop()
        }
    }

    Scaffold(
        containerColor = Color(0xFF0B1020),
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            NavigationBar(containerColor = Color(0xFF0F172A)) {
                AppTab.entries.forEach { tab ->
                    NavigationBarItem(
                        selected = currentTab == tab,
                        onClick = { currentTab = tab },
                        icon = {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label,
                            )
                        },
                        label = { Text(tab.label) },
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            when (currentTab) {
                AppTab.EXCHANGE -> ExchangeScreen(
                    myCard = myCard,
                    peers = peers,
                    statusMessage = if (hasNearbyPermissions) statusMessage else "デモモード(権限許可で実機探索)",
                    hasCameraPermission = hasCameraPermission,
                    hasNearbyPermissions = hasNearbyPermissions,
                    onRequestPermissions = {
                        permissionLauncher.launch(PermissionHelper.requiredExchangePermissions())
                    },
                    onSendCard = { peer, onResult ->
                        transport.sendCardTo(peer.endpointId, myCard, onResult)
                    },
                    catchCardEvent = catchCardEvent,
                    onDismissCatchCard = { catchCardEvent = null },
                    feedbackEffects = feedbackEffects,
                    onShowMessage = { msg ->
                        scope.launch { snackbarHostState.showSnackbar(msg) }
                    },
                )

                AppTab.BINDER -> BinderScreen(receivedCards = receivedCards)

                AppTab.MY_CARD -> MyCardEditScreen(
                    myCard = myCard,
                    onSave = { updated ->
                        repository.saveMyCard(updated)
                        transport.updateLocalCard(repository.myCard.value)
                        scope.launch {
                            snackbarHostState.showSnackbar("マイカードを保存しました!")
                        }
                    },
                )
            }
        }
    }
}
