package com.pj101.shuttomeish.data

import android.content.Context
import com.pj101.shuttomeish.model.CardTheme
import com.pj101.shuttomeish.model.ProfileCard
import com.pj101.shuttomeish.model.ReceivedCard
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject

class CardRepository(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _myCard = MutableStateFlow(loadMyCard())
    val myCard: StateFlow<ProfileCard> = _myCard.asStateFlow()

    private val _receivedCards = MutableStateFlow(loadReceivedCards())
    val receivedCards: StateFlow<List<ReceivedCard>> = _receivedCards.asStateFlow()

    private fun loadMyCard(): ProfileCard {
        val raw = prefs.getString(KEY_MY_CARD, null)
        if (!raw.isNullOrBlank()) {
            ProfileCard.fromJsonString(raw)?.let { return it }
        }
        val initial = ProfileCard(
            displayName = "ヤマダ タロウ",
            subtitle = "シュッと試作中",
            personalityType = "INTP",
            quirkyLike = "階段が好きらしい",
            instagramUrl = "",
            facebookUrl = "",
            theme = CardTheme.HOLO_PRISM,
        )
        prefs.edit().putString(KEY_MY_CARD, initial.toJson().toString()).apply()
        return initial
    }

    fun saveMyCard(card: ProfileCard) {
        val normalized = card.copy(
            displayName = card.displayName.trim().ifBlank { "ななし" },
            subtitle = card.subtitle.trim(),
            quirkyLike = card.quirkyLike.trim(),
            instagramUrl = card.instagramUrl.trim(),
            facebookUrl = card.facebookUrl.trim(),
        )
        _myCard.value = normalized
        prefs.edit().putString(KEY_MY_CARD, normalized.toJson().toString()).apply()
    }

    private fun loadReceivedCards(): List<ReceivedCard> {
        val raw = prefs.getString(KEY_RECEIVED_CARDS, null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val item = array.optJSONObject(i) ?: continue
                    ReceivedCard.fromJson(item)?.let { add(it) }
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun persistReceivedCards(cards: List<ReceivedCard>) {
        val array = JSONArray()
        cards.forEach { array.put(it.toJson()) }
        prefs.edit().putString(KEY_RECEIVED_CARDS, array.toString()).apply()
    }

    /**
     * Inserts a new card at the top, or updates an existing card from the same sender ID
     * (bumping exchangeCount and moving it to the top).
     */
    fun saveReceivedCard(card: ProfileCard): ReceivedCard {
        val now = System.currentTimeMillis()
        val current = _receivedCards.value
        val existing = current.firstOrNull { it.card.id == card.id }
        val updatedEntry = if (existing != null) {
            ReceivedCard(
                card = card,
                receivedAtMillis = now,
                exchangeCount = existing.exchangeCount + 1,
            )
        } else {
            ReceivedCard(
                card = card,
                receivedAtMillis = now,
                exchangeCount = 1,
            )
        }
        val nextList = listOf(updatedEntry) + current.filterNot { it.card.id == card.id }
        _receivedCards.value = nextList
        persistReceivedCards(nextList)
        return updatedEntry
    }

    companion object {
        private const val PREFS_NAME = "shutto_meish_prefs"
        private const val KEY_MY_CARD = "my_card_json"
        private const val KEY_RECEIVED_CARDS = "received_cards_json"
    }
}
