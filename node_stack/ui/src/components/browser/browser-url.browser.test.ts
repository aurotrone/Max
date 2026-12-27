import { expect, it } from "vitest";
import { bareNameAddress, resolveBrowserAddressInput } from "./browser-url.ts";

it("offers Go to only for text that could be a host", () => {
  expect(bareNameAddress("max browser panel search")).toBeNull();
  expect(bareNameAddress("devbox docs/a")).toBeNull();
  expect(bareNameAddress("devbox")).toBe("https://devbox/");
  expect(bareNameAddress("devbox/a b")).toBe("https://devbox/a%20b");
  expect(resolveBrowserAddressInput("max browser panel search")).toBe(
    "https://www.google.com/search?q=max+browser+panel+search",
  );
});
