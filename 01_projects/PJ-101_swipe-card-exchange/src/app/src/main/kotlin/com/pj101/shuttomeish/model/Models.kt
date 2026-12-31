package com.pj101.shuttomeish.model

import androidx.compose.ui.graphics.Color
import org.json.JSONObject
import java.util.UUID

enum class CardTheme(
    val displayName: String,
    val borderColors: List<Color>,
    val surfaceColors: List<Color>,
    val badgeColor: Color,
    val accentColor: Color,
) {
    HOLO_PRISM(
        displayName = "ホロプリズム",
        borderColors = listOf(Color(0xFFA855F7), Color(0xFF38BDF8), Color(0xFFF472B6), Color(0xFFFBBF24)),
        surfaceColors = listOf(Color(0xFF1E1B4B), Color(0xFF172554), Color(0xFF3B0764)),
        badgeColor = Color(0xFF6366F1),
        accentColor = Color(0xFFFDE047),
    ),
    CYBER_BLUE(
        displayName = "サイバーブルー",
        borderColors = listOf(Color(0xFF06B6D4), Color(0xFF3B82F6), Color(0xFF2DD4BF)),
        surfaceColors = listOf(Color(0xFF082F49), Color(0xFF0F172A), Color(0xFF115E59)),
        badgeColor = Color(0xFF0284C7),
        accentColor = Color(0xFF67E8F9),
    ),
    SUNSET_GOLD(
        displayName = "サンセットゴールド",
        borderColors = listOf(Color(0xFFF59E0B), Color(0xFFFB7185), Color(0xFFFDE047)),
        surfaceColors = listOf(Color(0xFF431407), Color(0xFF1E1B4B), Color(0xFF701A75)),
        badgeColor = Color(0xFFEA580C),
        accentColor = Color(0xFFFED7AA),
    );

    companion object {
        fun fromNameSafe(name: String?): CardTheme =
            entries.firstOrNull { it.name == name } ?: HOLO_PRISM
    }
}

val PERSONALITY_TYPES: List<String> = listOf(
    "未設定",
    "INTJ", "INTP", "ENTJ", "ENTP",
    "INFJ", "INFP", "ENFJ", "ENFP",
    "ISTJ", "ISFJ", "ESTJ", "ESFJ",
    "ISTP", "ISFP", "ESTP", "ESFP",
)

data class ProfileCard(
    val id: String = UUID.randomUUID().toString(),
    val displayName: String,
    val subtitle: String = "",
    val personalityType: String = "未設定",
    val quirkyLike: String = "",
    val instagramUrl: String = "",
    val facebookUrl: String = "",
    val theme: CardTheme = CardTheme.HOLO_PRISM,
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id)
        put("displayName", displayName)
        put("subtitle", subtitle)
        put("personalityType", personalityType)
        put("quirkyLike", quirkyLike)
        put("instagramUrl", instagramUrl)
        put("facebookUrl", facebookUrl)
        put("theme", theme.name)
    }

    companion object {
        fun fromJson(json: JSONObject): ProfileCard {
            val id = json.optString("id").ifBlank { UUID.randomUUID().toString() }
            val name = json.optString("displayName").ifBlank { "ななし" }
            val type = json.optString("personalityType").ifBlank { "未設定" }
            return ProfileCard(
                id = id,
                displayName = name,
                subtitle = json.optString("subtitle"),
                personalityType = if (type in PERSONALITY_TYPES) type else "未設定",
                quirkyLike = json.optString("quirkyLike"),
                instagramUrl = json.optString("instagramUrl"),
                facebookUrl = json.optString("facebookUrl"),
                theme = CardTheme.fromNameSafe(json.optString("theme")),
            )
        }

        fun fromJsonString(raw: String): ProfileCard? = runCatching {
            fromJson(JSONObject(raw))
        }.getOrNull()
    }
}

data class ReceivedCard(
    val card: ProfileCard,
    val receivedAtMillis: Long,
    val exchangeCount: Int = 1,
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("card", card.toJson())
        put("receivedAtMillis", receivedAtMillis)
        put("exchangeCount", exchangeCount)
    }

    companion object {
        fun fromJson(json: JSONObject): ReceivedCard? = runCatching {
            val cardJson = json.getJSONObject("card")
            ReceivedCard(
                card = ProfileCard.fromJson(cardJson),
                receivedAtMillis = json.optLong("receivedAtMillis", System.currentTimeMillis()),
                exchangeCount = json.optInt("exchangeCount", 1).coerceAtLeast(1),
            )
        }.getOrNull()
    }
}

data class NearbyPeer(
    val endpointId: String,
    val displayName: String,
    val personalityType: String = "未設定",
    val quirkyLike: String = "",
    val isConnected: Boolean = false,
    val isDemo: Boolean = false,
)

/**
 * Normalizes a user-entered social handle or URL into an https URL suitable for ACTION_VIEW.
 * Returns null when the input is blank.
 */
fun normalizeSocialUrl(raw: String, basePrefix: String): String? {
    val trimmed = raw.trim()
    if (trimmed.isEmpty()) return null
    if (trimmed.startsWith("https://", ignoreCase = true) ||
        trimmed.startsWith("http://", ignoreCase = true)
    ) {
        return trimmed
    }
    if (trimmed.contains(".") && !trimmed.startsWith("@")) {
        return "https://$trimmed"
    }
    val handle = trimmed.trimStart('@').trim('/')
    if (handle.isEmpty()) return null
    return "$basePrefix$handle"
}

const val INSTAGRAM_BASE_URL = "https://instagram.com/"
const val FACEBOOK_BASE_URL = "https://facebook.com/"

/**
 * Encodes a short card preview string for Nearby Connections endpointName (<= 75 UTF-8 bytes).
 */
fun encodeEndpointPreview(card: ProfileCard, maxBytes: Int = 75): String {
    val safeName = card.displayName.replace("|", " ").trim().ifBlank { "ななし" }
    val safeType = card.personalityType.replace("|", " ").trim().ifBlank { "未設定" }
    val safeQuirky = card.quirkyLike.replace("|", " ").trim()
    val full = "$safeName|$safeType|$safeQuirky"
    return truncateUtf8(full, maxBytes)
}

fun parseEndpointPreview(endpointId: String, raw: String): NearbyPeer {
    val parts = raw.split("|", limit = 3)
    val name = parts.getOrNull(0)?.trim().orEmpty().ifBlank { "近くのユーザー" }
    val type = parts.getOrNull(1)?.trim().orEmpty().ifBlank { "未設定" }
    val quirky = parts.getOrNull(2)?.trim().orEmpty()
    return NearbyPeer(
        endpointId = endpointId,
        displayName = name,
        personalityType = if (type in PERSONALITY_TYPES) type else "未設定",
        quirkyLike = quirky,
    )
}

internal fun truncateUtf8(input: String, maxBytes: Int): String {
    if (input.toByteArray(Charsets.UTF_8).size <= maxBytes) return input
    val sb = StringBuilder()
    var used = 0
    for (ch in input) {
        val charBytes = ch.toString().toByteArray(Charsets.UTF_8).size
        if (used + charBytes > maxBytes) break
        sb.append(ch)
        used += charBytes
    }
    return sb.toString()
}
