import { createServer as createHttpServer } from 'node:http';

const items = Object.freeze([
  Object.freeze({ id: 'item-001', name: 'Keyboard', quantity: 8 }),
  Object.freeze({ id: 'item-002', name: 'Mouse', quantity: 14 }),
]);

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

export function createServer() {
  return createHttpServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');

    if (request.method !== 'GET') {
      response.writeHead(405, { allow: 'GET' });
      response.end();
      return;
    }

    if (url.pathname === '/healthz') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (url.pathname === '/api/items') {
      sendJson(response, 200, { items });
      return;
    }

    sendJson(response, 404, { error: 'not_found' });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number.parseInt(process.env.PORT ?? '8080', 10);
  const server = createServer();
  server.listen(port, '0.0.0.0', () => {
    process.stdout.write(`secure-delivery-demo listening on ${port}\n`);
  });
}
