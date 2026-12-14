// `.sql` imports are run at build time by the sqlite plugin in vite.config.ts.
declare module "*.sql" {
  const rows: Record<string, unknown>[];
  export default rows;
}
