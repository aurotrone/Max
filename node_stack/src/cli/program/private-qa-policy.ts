export function isPrivateQaCliEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.MAX_ENABLE_PRIVATE_QA_CLI === "1";
}
