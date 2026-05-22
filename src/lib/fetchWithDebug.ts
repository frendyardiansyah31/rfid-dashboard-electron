import { logger } from './logger';

export async function fetchWithDebug(
  url: string,
  options?: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  }
) {
  const start = Date.now();
  const method = options?.method ?? 'GET';

  // Pre-request log — confirms the URL before any network call
  console.debug('[fetch] →', method, url);
  void logger.info('[fetch] request', { method, url });

  try {
    const res = await fetch(url, {
      method,
      headers: options?.headers,
      body: options?.body as BodyInit | null | undefined,
    });

    const duration = Date.now() - start;
    const status = res.status;
    const ok = status >= 200 && status < 300;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any = null;
    const raw = await res.text();
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }

    void logger.info('[fetch] response', {
      url,
      status,
      ok,
      duration,
      preview:
        typeof data === 'string'
          ? data.slice(0, 300)
          : JSON.stringify(data).slice(0, 300),
    });

    if (!ok) throw new Error(`HTTP ${status}`);

    return data;
  } catch (err) {
    const duration = Date.now() - start;
    const errMsg = err instanceof Error ? err.message : String(err);

    // Detect probable CORS block: TypeError + "Failed to fetch" while online
    // Browser hides the exact reason for security, but this pattern is unmistakable
    const likelyCors =
      err instanceof TypeError &&
      (errMsg === 'Failed to fetch' || errMsg === 'Load failed') &&
      navigator.onLine;

    if (likelyCors) {
      console.error(
        '[fetch] ⚠️ CORS block suspected on', url,
        '\n  Fix (dev): make sure Vite proxy is configured in vite.config.ts → server.proxy',
        '\n  Fix (prod): add Access-Control-Allow-Origin header on the API server',
      );
    }

    void logger.error('[fetch] failed', {
      url,
      duration,
      likelyCors,
      userAgent: navigator.userAgent,
      location: window.location.href,
      errorType: err instanceof Error ? err.constructor.name : typeof err,
      message: errMsg,
      stack: err instanceof Error ? err.stack : undefined,
    });

    throw err;
  }
}
