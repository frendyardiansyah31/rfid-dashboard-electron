async function append(level: string, message: string, context?: unknown): Promise<void> {
  try {
    const api = (window as unknown as { electronAPI?: { log: (l: string, m: string, c?: unknown) => Promise<void> } }).electronAPI;
    if (api?.log) {
      await api.log(level, message, context);
    }
  } catch {
    // logger never crashes app
  }
}

export const logger = {
  error: (msg: string, ctx?: Record<string, unknown>) => append('ERROR', msg, ctx),
  warn:  (msg: string, ctx?: Record<string, unknown>) => append('WARN',  msg, ctx),
  info:  (msg: string, ctx?: Record<string, unknown>) => append('INFO',  msg, ctx),
};
