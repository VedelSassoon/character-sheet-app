import { expect, test, vi } from 'vitest';
import { send } from './http';

test('adds the CSRF header and keeps the caller’s headers', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response());

  await send('/api/v1/me', { method: 'PATCH', headers: { 'If-Match': '"1"' } }, fetcher);

  const [path, init] = fetcher.mock.calls[0] ?? [];
  const headers = new Headers(init?.headers);
  expect(path).toBe('/api/v1/me');
  expect(init?.method).toBe('PATCH');
  expect(headers.get('X-CSRF')).toBe('1');
  expect(headers.get('If-Match')).toBe('"1"');
});
