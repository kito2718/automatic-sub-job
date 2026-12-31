package com.pj101.shuttomeish.transport

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import com.google.android.gms.nearby.connection.Strategy
import com.pj101.shuttomeish.model.CardTheme
import com.pj101.shuttomeish.model.NearbyPeer
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.model.encodeEndpointPreview
import com.pj101.shuttomeish.model.parseEndpointPreview
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Plan 1 transport for v0.01: Google Nearby Connections API (P2P_CLUSTER).
 * Works completely offline with zero server cost between Android devices.
 */
class NearbyConnectionsTransport(context: Context) : CardTransport {
    private val connectionsClient = Nearby.getConnectionsClient(context.applicationContext)
    private val mainHandler = Handler(Looper.getMainLooper())

    private val _peers = MutableStateFlow<List<NearbyPeer>>(emptyList())
    override val peers: StateFlow<List<NearbyPeer>> = _peers.asStateFlow()

    private val _incomingCards = MutableSharedFlow<ProfileCard>(extraBufferCapacity = 8)
    override val incomingCards: SharedFlow<ProfileCard> = _incomingCards.asSharedFlow()

    private val _statusMessage = MutableStateFlow("待機中")
    override val statusMessage: StateFlow<String> = _statusMessage.asStateFlow()

    private val _isRunning = MutableStateFlow(false)
    override val isRunning: StateFlow<Boolean> = _isRunning.asStateFlow()

    private val discoveredMap = linkedMapOf<String, NearbyPeer>()
    private val connectedEndpoints = linkedSetOf<String>()
    private val pendingSends = mutableMapOf<String, PendingSend>()

    private var currentLocalCard: ProfileCard? = null
    private var lastEndpointPreview: String = ""

    private data class PendingSend(
        val card: ProfileCard,
        val onResult: (Boolean, String) -> Unit,
    )

    private val payloadCallback = object : PayloadCallback() {
        override fun onPayloadReceived(endpointId: String, payload: Payload) {
            if (payload.type != Payload.Type.BYTES) return
            val bytes = payload.asBytes() ?: return
            val raw = bytes.toString(Charsets.UTF_8)
            val card = ProfileCard.fromJsonString(raw) ?: return
            // Update peer preview with the richer received card info
            discoveredMap[endpointId] = NearbyPeer(
                endpointId = endpointId,
                displayName = card.displayName,
                personalityType = card.personalityType,
                quirkyLike = card.quirkyLike,
                isConnected = endpointId in connectedEndpoints,
            )
            publishPeers()
            _incomingCards.tryEmit(card)
        }

        override fun onPayloadTransferUpdate(endpointId: String, update: PayloadTransferUpdate) {
            // No-op for small single-packet byte payloads
        }
    }

    private val connectionLifecycleCallback = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpointId: String, info: ConnectionInfo) {
            val preview = parseEndpointPreview(endpointId, info.endpointName)
            discoveredMap[endpointId] = preview.copy(isConnected = endpointId in connectedEndpoints)
            publishPeers()
            // Auto-accept on both sides for instant "シュッと" UX in v0.01
            connectionsClient.acceptConnection(endpointId, payloadCallback)
        }

        override fun onConnectionResult(endpointId: String, result: ConnectionResolution) {
            val pending = pendingSends.remove(endpointId)
            when (result.status.statusCode) {
                ConnectionsStatusCodes.STATUS_OK -> {
                    connectedEndpoints.add(endpointId)
                    discoveredMap[endpointId]?.let {
                        discoveredMap[endpointId] = it.copy(isConnected = true)
                    }
                    publishPeers()
                    if (pending != null) {
                        sendPayloadNow(endpointId, pending.card, pending.onResult)
                    }
                }
                ConnectionsStatusCodes.STATUS_ALREADY_CONNECTED_TO_ENDPOINT -> {
                    connectedEndpoints.add(endpointId)
                    publishPeers()
                    if (pending != null) {
                        sendPayloadNow(endpointId, pending.card, pending.onResult)
                    }
                }
                else -> {
                    pending?.onResult?.invoke(false, "接続に失敗しました(${result.status.statusCode})")
                }
            }
        }

        override fun onDisconnected(endpointId: String) {
            connectedEndpoints.remove(endpointId)
            discoveredMap[endpointId]?.let {
                discoveredMap[endpointId] = it.copy(isConnected = false)
            }
            pendingSends.remove(endpointId)?.onResult?.invoke(false, "相手との接続が切れました")
            publishPeers()
        }
    }

    private val endpointDiscoveryCallback = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(endpointId: String, info: DiscoveredEndpointInfo) {
            val preview = parseEndpointPreview(endpointId, info.endpointName)
            discoveredMap[endpointId] = preview.copy(isConnected = endpointId in connectedEndpoints)
            publishPeers()
        }

        override fun onEndpointLost(endpointId: String) {
            discoveredMap.remove(endpointId)
            connectedEndpoints.remove(endpointId)
            pendingSends.remove(endpointId)?.onResult?.invoke(false, "相手が見つからなくなりました")
            publishPeers()
        }
    }

    override fun start(myCard: ProfileCard) {
        currentLocalCard = myCard
        val preview = encodeEndpointPreview(myCard)
        if (_isRunning.value && preview == lastEndpointPreview) return

        // Restart advertising if running with a stale preview
        if (_isRunning.value) {
            stopInternal(clearDiscovered = false)
        }

        lastEndpointPreview = preview
        _isRunning.value = true
        _statusMessage.value = "近くを探索中..."

        val advertisingOptions = AdvertisingOptions.Builder()
            .setStrategy(STRATEGY)
            .build()
        val discoveryOptions = DiscoveryOptions.Builder()
            .setStrategy(STRATEGY)
            .build()

        connectionsClient.startAdvertising(
            preview,
            SERVICE_ID,
            connectionLifecycleCallback,
            advertisingOptions,
        ).addOnFailureListener { e ->
            _statusMessage.value = "発信エラー: ${e.localizedMessage ?: "Nearby設定を確認"}"
        }

        connectionsClient.startDiscovery(
            SERVICE_ID,
            endpointDiscoveryCallback,
            discoveryOptions,
        ).addOnSuccessListener {
            updateStatusFromPeers()
        }.addOnFailureListener { e ->
            _statusMessage.value = "探索エラー: ${e.localizedMessage ?: "権限を確認"}"
        }
    }

    override fun updateLocalCard(myCard: ProfileCard) {
        currentLocalCard = myCard
        val newPreview = encodeEndpointPreview(myCard)
        if (_isRunning.value && newPreview != lastEndpointPreview) {
            lastEndpointPreview = newPreview
            connectionsClient.stopAdvertising()
            val advertisingOptions = AdvertisingOptions.Builder()
                .setStrategy(STRATEGY)
                .build()
            connectionsClient.startAdvertising(
                newPreview,
                SERVICE_ID,
                connectionLifecycleCallback,
                advertisingOptions,
            )
        }
    }

    override fun sendCardTo(
        endpointId: String,
        card: ProfileCard,
        onResult: (Boolean, String) -> Unit,
    ) {
        if (endpointId == CardTransport.DEMO_ENDPOINT_ID) {
            // Simulate a snappy card flight and return a fun demo card for solo testing
            mainHandler.postDelayed({
                val demoCard = ProfileCard(
                    id = "demo-satou-hanako-001",
                    displayName = "サトウ ハナコ(デモ)",
                    subtitle = "ShuttoMeish 練習カード",
                    personalityType = "ENFP",
                    quirkyLike = "長いレシートが地味に苦手",
                    instagramUrl = "https://instagram.com/instagram",
                    facebookUrl = "https://facebook.com/meta",
                    theme = CardTheme.SUNSET_GOLD,
                )
                onResult(true, "デモ相手へシュッと送信しました!")
                _incomingCards.tryEmit(demoCard)
            }, 380L)
            return
        }

        if (endpointId in connectedEndpoints) {
            sendPayloadNow(endpointId, card, onResult)
            return
        }

        pendingSends[endpointId] = PendingSend(card, onResult)
        val localPreview = encodeEndpointPreview(card)
        connectionsClient.requestConnection(
            localPreview,
            endpointId,
            connectionLifecycleCallback,
        ).addOnFailureListener { e ->
            val apiCode = (e as? ApiException)?.statusCode
            if (apiCode == ConnectionsStatusCodes.STATUS_ALREADY_CONNECTED_TO_ENDPOINT) {
                pendingSends.remove(endpointId)
                connectedEndpoints.add(endpointId)
                publishPeers()
                sendPayloadNow(endpointId, card, onResult)
            } else {
                pendingSends.remove(endpointId)
                onResult(false, "送信準備に失敗: ${e.localizedMessage ?: apiCode}")
            }
        }
    }

    private fun sendPayloadNow(
        endpointId: String,
        card: ProfileCard,
        onResult: (Boolean, String) -> Unit,
    ) {
        val bytes = card.toJson().toString().toByteArray(Charsets.UTF_8)
        val payload = Payload.fromBytes(bytes)
        connectionsClient.sendPayload(endpointId, payload)
            .addOnSuccessListener {
                onResult(true, "シュッと届けました!")
            }
            .addOnFailureListener { e ->
                onResult(false, "送信失敗: ${e.localizedMessage ?: "再試行してください"}")
            }
    }

    override fun stop() {
        stopInternal(clearDiscovered = true)
        _statusMessage.value = "停止中"
    }

    private fun stopInternal(clearDiscovered: Boolean) {
        _isRunning.value = false
        connectionsClient.stopAdvertising()
        connectionsClient.stopDiscovery()
        if (clearDiscovered) {
            connectionsClient.stopAllEndpoints()
            discoveredMap.clear()
            connectedEndpoints.clear()
            pendingSends.clear()
            publishPeers()
        }
    }

    private fun publishPeers() {
        _peers.value = discoveredMap.values.toList()
        if (_isRunning.value) {
            updateStatusFromPeers()
        }
    }

    private fun updateStatusFromPeers() {
        val count = discoveredMap.size
        _statusMessage.value = if (count == 0) {
            "近くを探索中...(デモ相手でも試せます)"
        } else {
            "${count}人のカードレーダーを検知!"
        }
    }

    companion object {
        private const val SERVICE_ID = "com.pj101.shuttomeish.v001"
        private val STRATEGY = Strategy.P2P_CLUSTER
    }
}
