package ai.max.app.ui.chat

import ai.max.app.chat.ChatBrowserTab
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class ChatBrowserCardTest {
  @Test
  fun focusUrlPreservesGatewayMountAndExactSessionAndNodeIdentity() {
    assertEquals(
      "https://gateway.example.test:8443/max/focus/browser?sessionKey=agent%3Aops%3Aproof%2Fone&target=node&profile=work%20browser&targetId=..&node=node%2Fone",
      chatBrowserUrl(
        "https://gateway.example.test:8443/max?old=true#old",
        "agent:ops:proof/one",
        ChatBrowserTab("node", "node/one", "work browser", "..", "https://example.test", null),
      ),
    )
  }
}
