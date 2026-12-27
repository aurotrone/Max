/**
 * Which persisted keys are machine-level UI preferences (#145213).
 *
 * Only these leave localStorage for the machine's shared store, so native
 * Desktop and every browser that opens this machine's Webapp show the same
 * choices. Scoped families keep their scope inside the key name (a
 * `….profile.<name>` or per-connection suffix): only the location changes.
 *
 * Deliberately NOT here (they stay in this browser/window):
 * - credentials, grants and connection config: gateway registry, custom model
 *   endpoints, plugin decisions and preview-script grants, embed permissions;
 * - per-window or per-device runtime state: layout tree, open tiles and tabs,
 *   last route/session, scroll, zoom, pet and popout geometry, keep-awake;
 * - drafts, queues, journals and caches: composer queue, in-flight turns,
 *   pending/prepared submissions, previews, pricing, backend skin cache, the
 *   "provider configured" onboarding cache (each backend answers that itself);
 * - one-off notices: butterbar, update and real-profile prompts.
 */

const SHARED_KEYS: ReadonlySet<string> = new Set([
  // Appearance.
  'max-desktop-theme-v2',
  'max-desktop-mode-v1',
  'max-desktop-profile-themes-v1',
  'max-desktop-profile-modes-v1',
  'max-desktop-user-themes-v1',
  'max.desktop.backdrop.v1',
  'max.desktop.chat-text-scale.v1',
  'max.desktop.edgeHoverReveal.v1',
  'max.desktop.interfaceMode.v1',
  'max.desktop.portalAccent.v1',
  'max.desktop.portalArtwork.v1',
  'max.desktop.portalDensity.v1',
  'max.desktop.portalReadingWidth.v1',
  'max.desktop.portalSidebarStyle.v1',
  'max.desktop.textDirection',
  'max.desktop.translucency.v2',
  'max.desktop.user-bubble-transparency.v1',
  // Sessions sidebar and profile rail.
  'max.desktop.agentShell.v1',
  'max.desktop.agentsGroupedByWorkspace',
  'max.desktop.profileColors',
  'max.desktop.profileOrder',
  'max.desktop.profileRailVisible',
  'max.desktop.sessionListDensity',
  'max.desktop.sessionOrder',
  'max.desktop.sessionOrder.manual',
  'max.desktop.showAllProfiles',
  'max.desktop.sidebarAgentsGrouped.allProfiles',
  'max.desktop.sidebarCardRows',
  'max.desktop.sidebarGrouping',
  'max.desktop.sidebarGrouping.allProfiles',
  'max.desktop.sidebarHideMessaging',
  'max.desktop.sidebarRowMeta',
  'max.desktop.sidebarShowAllSessions',
  'max.desktop.sidebarShowArchived',
  'max.desktop.sidebarSortKey',
  // Status bar.
  'max.desktop.statusbarHidden.v2',
  'max.desktop.statusbarOrder.v1',
  'max.desktop.statusbarVisible.v2',
  // Transcript and tools.
  'max.desktop.hideThreadTimeline',
  'max.desktop.reasoning.collapsedByDefault',
  'max.desktop.toolView.hideCodeDiffs',
  'max.desktop.toolView.technical',
  // Shell, panes and behaviour.
  'max.desktop.alwaysExternalLinks.v1',
  'max.desktop.capabilities.catalogCardView',
  'max.desktop.composerAutopredict.v1',
  'max.desktop.composerPopout.enabled',
  'max.desktop.composerPopout.gesturesEnabled',
  'max.desktop.files.showIgnored',
  'max.desktop.keybinds',
  'max.desktop.layoutPresets.v2',
  'max.desktop.panesFlipped',
  'max.desktop.tabStripDefault',
  'max.desktop.titlebarAppActions',
  // Guidance: what the user already skipped, saw or dismissed does not come
  // back in every new browser or origin (#145600).
  'max-onboarding-skipped-v1',
  'max.desktop.guidance.v1',
  'max.desktop.tips.last.v1',
  'max.desktop.tips.next.v1',
  'max.desktop.tips.retired.v1',
  'max.desktop.tips.rotation.v1',
  'max.desktop.tips.shownAt.v1',
  'max.desktop.tours.v1',
  // Sound and media.
  'max.desktop.autoSpeakReplies',
  'max.desktop.completionSoundVariantId',
  'max.desktop.completionSoundVolume',
  'max.desktop.hapticsMuted',
  'max.desktop.videoPlaybackSpeed',
  // Model picker.
  'max.desktop.collapsed-providers',
  'max.desktop.favorite-models',
  // visible-models is a diff against known-models: they only make sense together.
  'max.desktop.known-models',
  'max.desktop.model-presets',
  'max.desktop.visible-models'
])

/** Families whose scope rides in the key suffix (gateway aliases/order/collapsed). */
const SHARED_PREFIXES: readonly string[] = ['max.desktop.sidebar.gatewayGroups.v1.']

export function isSharedPreferenceKey(key: string): boolean {
  return SHARED_KEYS.has(key) || SHARED_PREFIXES.some(prefix => key.startsWith(prefix))
}
