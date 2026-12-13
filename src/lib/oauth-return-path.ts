const PENDING_OAUTH_KEY = 'homie_pending_oauth_return';

export function oauthReturnPath(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\u0000-\u001f\u007f]/.test(value)
  ) {
    return '/';
  }
  const origin = 'https://app.invalid';
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || target.pathname.startsWith('//')) return '/';
    return target.pathname + target.search + target.hash;
  } catch {
    return '/';
  }
}

export function savePendingOAuthReturn(path: string): void {
  try {
    const safe = oauthReturnPath(path);
    if (safe !== '/') sessionStorage.setItem(PENDING_OAUTH_KEY, safe);
  } catch {
    // sessionStorage unavailable
  }
}

export function consumePendingOAuthReturn(): string | null {
  try {
    const raw = sessionStorage.getItem(PENDING_OAUTH_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_OAUTH_KEY);
    const safe = oauthReturnPath(raw);
    return safe !== '/' ? safe : null;
  } catch {
    return null;
  }
}