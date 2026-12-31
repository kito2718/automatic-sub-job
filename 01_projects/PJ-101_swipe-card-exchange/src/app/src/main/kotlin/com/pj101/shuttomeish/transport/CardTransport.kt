package com.pj101.shuttomeish.transport

import com.pj101.shuttomeish.model.NearbyPeer
import com.pj101.shuttomeish.model.ProfileCard
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * Abstraction for card exchange transport so v0.01 (Nearby Connections P2P)
 * can later be swapped with Plan 2 (BLE discovery + server relay for iOS/Android).
 */
interface CardTransport {
    val peers: StateFlow<List<NearbyPeer>>
    val incomingCards: SharedFlow<ProfileCard>
    val statusMessage: StateFlow<String>
    val isRunning: StateFlow<Boolean>

    fun start(myCard: ProfileCard)
    fun updateLocalCard(myCard: ProfileCard)
    fun sendCardTo(endpointId: String, card: ProfileCard, onResult: (Boolean, String) -> Unit)
    fun stop()

    companion object {
        const val DEMO_ENDPOINT_ID = "__demo_peer__"
    }
}
