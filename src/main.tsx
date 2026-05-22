import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { logger } from "./lib/logger";

// ─── Intercept semua console.* → tulis ke file log ───────────────────────────

const _c = {
  log:   console.log.bind(console),
  info:  console.info.bind(console),
  warn:  console.warn.bind(console),
  error: console.error.bind(console),
};

function serialize(args: unknown[]): string {
  return args
    .map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))
    .join(' ');
}

console.log   = (...args) => { _c.log(...args);   void logger.info(serialize(args)); };
console.info  = (...args) => { _c.info(...args);  void logger.info(serialize(args)); };
console.warn  = (...args) => { _c.warn(...args);  void logger.warn(serialize(args)); };
console.error = (...args) => { _c.error(...args); void logger.error(serialize(args)); };

// Error yang tidak ter-catch (runtime crash & promise rejection)
window.addEventListener('error', (e) => {
  void logger.error(`[uncaught] ${e.message}`, {
    filename: e.filename,
    lineno: e.lineno,
    stack: e.error?.stack,
  });
});

window.addEventListener('unhandledrejection', (e) => {
  void logger.error(`[unhandledrejection] ${String(e.reason)}`, {
    stack: (e.reason as Error)?.stack,
  });
});

// ─────────────────────────────────────────────────────────────────────────────

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
