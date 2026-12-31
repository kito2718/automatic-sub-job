package com.pj101.shuttomeish.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ModelsTest {
    @Test
    fun profileCard_jsonRoundTrip_preservesAllFields() {
        val original = ProfileCard(
            id = "test-id-001",
            displayName = "ヤマダ タロウ",
            subtitle = "テスト所属",
            personalityType = "INTP",
            quirkyLike = "階段が好きらしい",
            instagramUrl = "@taro_stairs",
            facebookUrl = "https://facebook.com/taro",
            theme = CardTheme.CYBER_BLUE,
        )
        val restored = ProfileCard.fromJsonString(original.toJson().toString())
        assertNotNull(restored)
        assertEquals(original, restored)
    }

    @Test
    fun receivedCard_jsonRoundTrip_preservesCountAndTimestamp() {
        val card = ProfileCard(id = "p2", displayName = "サトウ ハナコ", personalityType = "ENFP")
        val entry = ReceivedCard(card = card, receivedAtMillis = 1700000000000L, exchangeCount = 3)
        val restored = ReceivedCard.fromJson(entry.toJson())
        assertNotNull(restored)
        assertEquals(entry, restored)
    }

    @Test
    fun normalizeSocialUrl_handlesBlankHandlesAndFullUrls() {
        assertNull(normalizeSocialUrl("   ", INSTAGRAM_BASE_URL))
        assertEquals(
            "https://instagram.com/taro_stairs",
            normalizeSocialUrl("@taro_stairs", INSTAGRAM_BASE_URL),
        )
        assertEquals(
            "https://instagram.com/taro_stairs",
            normalizeSocialUrl("taro_stairs", INSTAGRAM_BASE_URL),
        )
        assertEquals(
            "https://facebook.com/my.page",
            normalizeSocialUrl("https://facebook.com/my.page", FACEBOOK_BASE_URL),
        )
        assertEquals(
            "https://facebook.com/my.page",
            normalizeSocialUrl("facebook.com/my.page", FACEBOOK_BASE_URL),
        )
    }

    @Test
    fun encodeAndParseEndpointPreview_respectsUtf8ByteLimit() {
        val longCard = ProfileCard(
            displayName = "とても長い名前のテストユーザーさん",
            personalityType = "INTP",
            quirkyLike = "古いビルの非常階段と螺旋階段を眺めるのが最近すごく好きらしい",
        )
        val encoded = encodeEndpointPreview(longCard, maxBytes = 75)
        assertTrue(encoded.toByteArray(Charsets.UTF_8).size <= 75)
        val peer = parseEndpointPreview("ep-1", encoded)
        assertEquals("ep-1", peer.endpointId)
        assertEquals("INTP", peer.personalityType)
    }
}
