import fs from 'node:fs';
import path from 'node:path';
import type { Hono } from 'hono';
import type { AppVariables } from './security/auth.js';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? 'application/octet-stream';
}

/**
 * Serves the pre-built Vite SPA (`apps/web/dist`) directly from the same Node.js process
 * for single-service, low-RAM hosting (e.g., Railway Free 0.5 GB RAM limit).
 */
export function registerStaticWebRoutes(
  app: Hono<{ Variables: AppVariables }>,
  webDistDir: string,
): boolean {
  const resolvedRoot = path.resolve(webDistDir);
  const indexHtmlPath = path.join(resolvedRoot, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    return false;
  }

  const indexHtml = fs.readFileSync(indexHtmlPath);

  app.get('*', (c, next) => {
    const reqPath = c.req.path;
    if (reqPath === '/api' || reqPath.startsWith('/api/')) {
      return next();
    }

    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(reqPath);
    } catch {
      return c.text('Bad Request', 400);
    }

    const relativePath = decodedPath.replace(/^\/+/, '');
    if (relativePath) {
      const candidate = path.resolve(resolvedRoot, relativePath);
      const isInsideRoot =
        candidate === resolvedRoot || candidate.startsWith(resolvedRoot + path.sep);

      if (isInsideRoot && fs.existsSync(candidate)) {
        const stat = fs.statSync(candidate);
        if (stat.isFile()) {
          const isHashedAsset = relativePath.startsWith('assets/');
          const content = fs.readFileSync(candidate);
          return c.body(content, 200, {
            'Content-Type': getMimeType(candidate),
            'Cache-Control': isHashedAsset
              ? 'public, max-age=31536000, immutable'
              : 'public, max-age=300',
          });
        }
      }
    }

    // SPA history fallback
    return c.body(indexHtml, 200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
  });

  return true;
}
