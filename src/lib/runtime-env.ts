type RuntimeLocals = {
  runtime?: {
    env?: Record<string, string | undefined>;
  };
};

/**
 * Přečte proměnnou prostředí z Cloudflare runtime (Secrets) nebo z buildu.
 * Díky tomu stejný kód funguje lokálně (`.env`) i na Cloudflare Pages.
 */
export function getEnv(locals: unknown, key: string): string | undefined {
  const runtime = (locals as RuntimeLocals | undefined)?.runtime;
  const fromRuntime = runtime?.env?.[key];
  if (typeof fromRuntime === 'string' && fromRuntime.length > 0) return fromRuntime;
  const fromBuild = (import.meta.env as Record<string, string | undefined>)[key];
  if (typeof fromBuild === 'string' && fromBuild.length > 0) return fromBuild;
  if (typeof process !== 'undefined') {
    const fromProcess = process.env?.[key];
    if (typeof fromProcess === 'string' && fromProcess.length > 0) return fromProcess;
  }
  return undefined;
}
