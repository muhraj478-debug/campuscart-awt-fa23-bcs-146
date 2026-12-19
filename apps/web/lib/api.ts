import type { ApiResponse } from '@campuscart/shared';
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const res = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const body = await res
    .json()
    .catch(() => ({ error: { message: 'The server could not be reached' } }));
  if (!res.ok) throw new ApiError(res.status, body.error?.message || 'Request failed');
  return body;
}
export const json = (value: unknown) => JSON.stringify(value);
