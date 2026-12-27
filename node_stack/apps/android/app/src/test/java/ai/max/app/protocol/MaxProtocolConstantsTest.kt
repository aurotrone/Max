package ai.max.app.protocol

import org.junit.Assert.assertTrue
import org.junit.Test

class MaxProtocolConstantsTest {
  @Test
  fun generatedCapabilitiesAreUniqueProtocolIds() {
    val values = MaxCapability.entries.map { it.rawValue }

    assertTrue(values.isNotEmpty())
    assertTrue(values.all { it.isNotBlank() && "." !in it })
    assertTrue(values.size == values.toSet().size)
  }

  @Test
  fun generatedCommandGroupsMatchTheirNamespaces() {
    val groups =
      listOf(
        MaxCameraCommand.NamespacePrefix to MaxCameraCommand.entries.map { it.rawValue },
        MaxSmsCommand.NamespacePrefix to MaxSmsCommand.entries.map { it.rawValue },
        MaxTalkCommand.NamespacePrefix to MaxTalkCommand.entries.map { it.rawValue },
        MaxLocationCommand.NamespacePrefix to MaxLocationCommand.entries.map { it.rawValue },
        MaxDeviceCommand.NamespacePrefix to MaxDeviceCommand.entries.map { it.rawValue },
        MaxNotificationsCommand.NamespacePrefix to MaxNotificationsCommand.entries.map { it.rawValue },
        MaxSystemCommand.NamespacePrefix to MaxSystemCommand.entries.map { it.rawValue },
        MaxPhotosCommand.NamespacePrefix to MaxPhotosCommand.entries.map { it.rawValue },
        MaxContactsCommand.NamespacePrefix to MaxContactsCommand.entries.map { it.rawValue },
        MaxCalendarCommand.NamespacePrefix to MaxCalendarCommand.entries.map { it.rawValue },
        MaxMotionCommand.NamespacePrefix to MaxMotionCommand.entries.map { it.rawValue },
        MaxCallLogCommand.NamespacePrefix to MaxCallLogCommand.entries.map { it.rawValue },
      )

    val commands = groups.flatMap { (prefix, values) -> values.onEach { assertTrue(it.startsWith(prefix)) } }
    assertTrue(commands.size == commands.toSet().size)
  }
}
