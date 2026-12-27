import type { Locator, Page } from "playwright";

export function navigationDrawerToggle(page: Page): Locator {
  return page
    .locator("max-app-topbar, max-chat-page, max-new-session-page")
    .getByRole("button", { name: /^(Expand|Collapse) sidebar$/, includeHidden: true })
    .filter({ visible: true })
    .first();
}
