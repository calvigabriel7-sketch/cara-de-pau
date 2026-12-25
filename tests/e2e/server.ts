import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};
/** Mesmo formato de endereço do GitHub Pages: o site fica em uma subpasta. */
export const BASE = '/cara-de-pau/';

/** Servidor estático que troca de pasta no meio do teste (nova versão) e pode sair do ar. */
export class Site {
  private server: Server;
  hits: string[] = [];
  /** Arquivo que finge não existir. */
  missing: string | null = null;
  constructor(public root = 'dist') {
    this.server = createServer((req, res) => {
      const path = new URL(req.url!, 'http://x').pathname;
      this.hits.push(path);
      if (!path.startsWith(BASE)) return void res.writeHead(404).end();
      if (this.missing && path.endsWith(this.missing)) return void res.writeHead(404).end();
      const file = join(process.cwd(), this.root, normalize(path.slice(BASE.length) || 'index.html'));
      if (!existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
      createReadStream(file).pipe(res);
    });
  }
  async start(): Promise<string> {
    await new Promise<void>((ok) => this.server.listen(0, '127.0.0.1', ok));
    return `http://localhost:${(this.server.address() as AddressInfo).port}${BASE}`;
  }
  stop() {
    this.server.closeAllConnections();
    return new Promise<void>((ok) => this.server.close(() => ok()));
  }
}
