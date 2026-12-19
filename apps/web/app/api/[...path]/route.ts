import { NextRequest } from 'next/server';
// Preserve the browser's Origin through the same-origin API gateway.
// This lets Express enforce its origin policy without trusting forwarded hosts.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function gateway(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const destination = new URL(
    `/api/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`,
    process.env.API_INTERNAL_URL || 'http://127.0.0.1:4100',
  );
  const headers = new Headers();
  for (const name of [
    'content-type',
    'cookie',
    'origin',
    'authorization',
    'idempotency-key',
    'accept',
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  let body: Uint8Array | undefined;
  if (!['GET', 'HEAD'].includes(request.method) && request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 65536) {
        await reader.cancel();
        return Response.json(
          { error: { message: 'Request body is too large', status: 413 } },
          { status: 413 },
        );
      }
      chunks.push(value);
    }
    body = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.length;
    }
  }
  try {
    const upstream = await fetch(destination, {
      method: request.method,
      headers,
      body: body as BodyInit | undefined,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    const responseHeaders = new Headers({ 'Cache-Control': 'no-store' });
    for (const name of [
      'content-type',
      'content-disposition',
      'x-request-id',
      'retry-after',
      'ratelimit',
      'ratelimit-policy',
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie())
      responseHeaders.append('Set-Cookie', cookie);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json(
      {
        error: {
          message: 'The API is unavailable. Check that the backend and database are running.',
          status: 502,
        },
      },
      { status: 502 },
    );
  }
}
export {
  gateway as GET,
  gateway as POST,
  gateway as PUT,
  gateway as PATCH,
  gateway as DELETE,
  gateway as OPTIONS,
};
