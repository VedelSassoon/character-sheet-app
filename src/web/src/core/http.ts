/** Sends a same-origin request with the CSRF header that the BFF requires on every request. */
export function send(path: string, init: RequestInit = {}, fetcher = fetch): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-CSRF', '1');
  return fetcher(path, { ...init, headers });
}
