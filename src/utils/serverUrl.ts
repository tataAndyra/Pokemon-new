/**
 * Resolves the WebSocket URL for `/ws/realtime` and `/ws/pvp`.
 *
 * - On the web (dev or deployed on the same origin), falls back to
 *   `window.location.host` so zero configuration is required.
 * - On packaged Electron / Capacitor Android builds (where `window.location`
 *   points to `127.0.0.1` or `localhost` without a backend), set
 *   `VITE_BACKEND_URL` (e.g. `https://seu-jogo.onrender.com`) at build time.
 */
export function getWebSocketUrl(wsPath: '/ws/realtime' | '/ws/pvp'): string {
  const configured = (import.meta.env?.VITE_BACKEND_URL as string | undefined)?.trim();
  if (configured) {
    const normalized = configured.replace(/\/+$/, '');
    if (normalized.startsWith('ws://') || normalized.startsWith('wss://')) {
      return `${normalized}${wsPath}`;
    }
    try {
      const parsed = new URL(normalized);
      const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${parsed.host}${wsPath}`;
    } catch {
      // Fall through to window.location if VITE_BACKEND_URL is malformed
    }
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${wsPath}`;
}
