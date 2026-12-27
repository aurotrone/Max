import path from "node:path";
import { shellEscapeBackslash as quote } from "../shared/shell-quote.js";

export function macosAppCliScripts(state: string, profile: string) {
  const current = path.join(state, "runtime/current");
  const packageRoot = path.join(current, "lib/node_modules/max");
  const serviceBun = path.join(state, "runtime/service/bun");
  const library = quote(path.join(current, "lib/libsqlite3.dylib"));
  const selected = path.join(state, "git-install/max/Max.mjs");
  const legacy = path.join(state, "git-install/lib/node_modules/max/Max.mjs");
  const releaseLauncher = path.join(state, "git-install/max-launcher.mjs");
  const signature = "#!/bin/sh\n# Max.app managed CLI (bundled runtime)\n";
  const profileLine = `export MAX_PROFILE="\${MAX_PROFILE:-${profile}}"\n`;
  const terminal = `export MAX_SQLITE_LIBRARY=${library}
exec ${quote(path.join(current, "bin/bun"))} ${quote(path.join(packageRoot, "max.mjs"))} "$@"
`;
  const service = `if [ "\${MAX_SERVICE_MARKER:-}" = max ] && [ "\${MAX_SERVICE_KIND:-gateway}" = gateway ] && [ "\${MAX_LAUNCHER_IPC:-}" = 1 ] && [ -x ${quote(serviceBun)} ] && [ -f ${quote(releaseLauncher)} ]; then
  if [ -z "\${MAX_SQLITE_LIBRARY:-}" ]; then
    export MAX_SQLITE_LIBRARY=${library}
  fi
  for entry in ${quote(selected)} ${quote(legacy)}; do
    if [ -f "$entry" ]; then
      MAX_RELEASE_LAUNCHER_FORWARDED=1 exec ${quote(serviceBun)} "$entry" "$@"
    fi
  done
fi
`;
  const legacyProfile = profile === "default" ? "" : `export MAX_PROFILE=${quote(profile)}\n`;
  return {
    packageRoot,
    serviceBun,
    releaseLauncher,
    selected,
    legacy,
    script: signature + profileLine + service + terminal,
    previous: [signature + profileLine + terminal, signature + legacyProfile + terminal],
  };
}
