/**
 * Counts requests that are taking long. The API runs on a free plan that
 * sleeps when nobody uses it, and the first request after that can take up
 * to a minute, so the page tells people instead of looking broken.
 */
let slowRequests = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const serverStatus = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  isWaking: () => slowRequests > 0,
  isWakingOnServer: () => false,
  start() {
    slowRequests++;
    emit();
  },
  end() {
    slowRequests--;
    emit();
  },
};
