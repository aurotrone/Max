export function isMaxIdEnabled(config: { enabled?: boolean } | undefined): boolean {
  return config?.enabled === true;
}
