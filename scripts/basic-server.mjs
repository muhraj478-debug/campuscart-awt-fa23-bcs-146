// Lab 01: intentionally uses core http + URL, without Express.
import http from 'node:http';
import { URL, pathToFileURL } from 'node:url';
const demo = [
  { name: 'Studio wireless headphones', price: 4500 },
  { name: 'Study notebook', price: 550 },
  { name: 'Campus backpack', price: 3200 },
];
export function handler(req, res) {
  const url = new URL(req.url, 'http://localhost:4200');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  let status = 200,
    result;
  if (url.pathname === '/') result = { message: 'Welcome to the CampusCart core-module server' };
  else if (url.pathname === '/about')
    result = { message: 'Lab 01: Node.js HTTP, URL, routes and queries' };
  else if (url.pathname === '/greet')
    result = { message: `Hello, ${(url.searchParams.get('name') || 'Guest').slice(0, 80)}!` };
  else if (url.pathname === '/math') {
    const a = Number(url.searchParams.get('a')),
      b = Number(url.searchParams.get('b'));
    if (
      !url.searchParams.has('a') ||
      !url.searchParams.has('b') ||
      !Number.isFinite(a) ||
      !Number.isFinite(b)
    ) {
      status = 400;
      result = { error: 'Provide valid numeric a and b query parameters' };
    } else result = { a, b, sum: a + b };
  } else if (url.pathname === '/search') {
    const query = (url.searchParams.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean),
      min = Number(url.searchParams.get('minPrice') || 0),
      max = Number(url.searchParams.get('maxPrice') || Number.MAX_SAFE_INTEGER);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) {
      status = 400;
      result = { error: 'Invalid price range' };
    } else {
      let matches = demo.filter(
        (p) =>
          query.every((w) => p.name.toLowerCase().includes(w)) && p.price >= min && p.price <= max,
      );
      if (url.searchParams.get('sort') === 'price') matches.sort((a, b) => a.price - b.price);
      if (url.searchParams.get('sort') === 'name')
        matches.sort((a, b) => a.name.localeCompare(b.name));
      result = { data: matches };
    }
  } else {
    status = 404;
    result = { error: 'Route not found' };
  }
  res.writeHead(status);
  res.end(JSON.stringify(result));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = http.createServer(handler);
  server.listen(Number(process.env.BASIC_PORT || 4200), '127.0.0.1', () =>
    console.log('Core-module demo: http://localhost:4200/greet?name=Muhammad'),
  );
}
