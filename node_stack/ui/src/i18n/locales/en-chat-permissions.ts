import type { TranslationMap } from "../lib/types.ts";
import { en } from "./en.ts";

const catalog = {
  chat: {
    permissions: {
      title: "Grant {permissions}",
      neededOn: "Max needs access on {node} to continue this action.",
      openApp:
        "Grant access in the Max Mac app on that device: Settings → This Mac → Permissions. Then tell the agent to try again.",
      ready: "Access is available. You can ask the agent to try again.",
      following: "Then grant the remaining permissions: {permissions}.",
      actions: {
        "not-determined": "Grant {permissions}",
        denied: "Open System Settings",
        "restart-required": "Relaunch Max",
        "stale-grant": "Open System Settings",
        "disabled-in-max": "Enable {permissions}",
      },
      tryAgain: "Try again",
      retryMessage: "I granted {permissions}, try again.",
      states: {
        "not-determined": "Choose Grant to review the permission request.",
        denied:
          "Max doesn’t have the required access on this Mac. Open System Settings to allow it.",
        "restart-required":
          "If you enabled access in System Settings, relaunch Max to make it available.",
        "stale-grant":
          "Max can’t use Accessibility. In System Settings, remove and re-add Max if it’s already allowed.",
        "disabled-in-max": "Choose Enable to review and enable this capability in Max.",
      },
      capabilities: {
        notifications: "Notifications",
        accessibility: "Accessibility",
        eventPosting: "Event posting",
        screenRecording: "Screen Recording",
        microphone: "Microphone",
        speechRecognition: "Speech Recognition",
        camera: "Camera",
        cameraEnabled: "Camera in Max",
        location: "Location",
        computerControl: "Computer control",
        canvas: "Canvas",
        automation: "Automation",
      },
    },
  },
} satisfies TranslationMap;

export const registerChatPermissionsEnglish = Object.assign(
  () => Object.assign(en.chat.permissions, catalog.chat.permissions),
  { catalog },
);
