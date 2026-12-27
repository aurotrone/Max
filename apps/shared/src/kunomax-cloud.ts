/**
 * Max Cloud agents: their public host is `<label>.agents.max.cc.cd`
 * (staging `<label>.agents.staging-nousresearch.com`), the URL the portal gives
 * each agent. Cloud updates an agent by replacing its image, so nothing may run
 * `max update` against one.
 */

const MAX_CLOUD_HOST_SUFFIXES = ['.agents.max.cc.cd', '.agents.staging-nousresearch.com']

/** Why an update target is skipped: the platform updates it. */
export const MAX_CLOUD_MANAGED = 'cloud-managed'

export function isMaxCloudUrl(url: null | string | undefined): boolean {
  if (!url) {
    return false
  }

  try {
    const host = new URL(url).hostname.toLowerCase()

    return MAX_CLOUD_HOST_SUFFIXES.some(suffix => host.endsWith(suffix))
  } catch {
    return false
  }
}
