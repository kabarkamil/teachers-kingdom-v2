import type { Context, MiddlewareHandler } from 'hono';
import { config } from '../config.js';

interface Bucket {
  count: number;
  resetAt: number;
}

export function resolveClientIp(
  c: Context,
  opts: { trustProxy?: boolean; isProduction?: boolean } = {},
): string {
  const trustProxy = opts.trustProxy ?? config.trustProxy;
  const isProd = opts.isProduction ?? config.isProduction;

  if (trustProxy) {
    return (
      c.req.header('cf-connecting-ip')?.trim() ||
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip')?.trim() ||
      'unknown'
    );
  }

  if (!isProd) {
    return (
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip')?.trim() ||
      'local'
    );
  }

  return 'direct';
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  trustProxy?: boolean;
  isProduction?: boolean;
}): MiddlewareHandler {
  const store = new Map<string, Bucket>();

  return async (c, next) => {
    const ip = resolveClientIp(c, {
      trustProxy: options.trustProxy,
      isProduction: options.isProduction,
    });
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    // Prevent unbounded memory growth under bot scans
    if (store.size > 5000) {
      for (const [k, b] of store.entries()) {
        if (b.resetAt <= now) store.delete(k);
      }
    }

    const existing = store.get(key);

    if (!existing || existing.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      await next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      c.header('Retry-After', String(retryAfterSec));
      return c.json(
        {
          error: 'RATE_LIMITED',
          message: 'Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar deneyin.',
        },
        429,
      );
    }

    existing.count += 1;
    await next();
  };
}
