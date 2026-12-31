/**
 * Tiny in-process circuit breaker for outbound partner calls.
 *
 * In sandboxes, CI runners and offline demos, provider hosts are often blackholed:
 * every request burns the full timeout. Once a host fails at the transport level we
 * remember it for a short window and skip the call, so checkout and dispatch stay
 * fast while still retrying automatically a minute later.
 */
const FAILURE_TTL_MS = 60_000;
const failures = new Map<string, { message: string; until: number }>();

export function isDown(key: string) {
  const entry = failures.get(key);
  if (!entry) return null;
  if (Date.now() > entry.until) {
    failures.delete(key);
    return null;
  }
  return { message: entry.message, retryInMs: entry.until - Date.now() };
}

export function markDown(key: string, message: string) {
  failures.set(key, { message, until: Date.now() + FAILURE_TTL_MS });
}

export function markUp(key: string) {
  failures.delete(key);
}

/** True for network-level failures (DNS, refused, TLS, timeout) as opposed to HTTP errors. */
export function isTransportError(error: unknown) {
  if (!(error instanceof Error)) return true;
  if (error.name === "AbortError" || error.name === "TimeoutError") return true;
  const message = error.message.toLowerCase();
  return (
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("econnrefused") ||
    message.includes("enotfound") ||
    message.includes("getaddrinfo") ||
    message.includes("socket") ||
    message.includes("timeout")
  );
}
