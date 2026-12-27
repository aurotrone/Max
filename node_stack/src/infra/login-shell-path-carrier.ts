export function prependShellPath(
  command: string,
  env: Record<string, string | undefined>,
  prefix: string,
): string {
  env.MAX_PREPEND_PATH = prefix;
  return `export PATH="\${MAX_PREPEND_PATH}\${PATH:+:$PATH}"; unset MAX_PREPEND_PATH; ${command}`;
}
