import { serve } from '@hono/node-server';
import { config, validateProductionConfig } from './config.js';
import { createDatabase, runMigrations } from './db/connection.js';
import { seedDatabase } from './db/seed.js';
import { createPrivilegedAccount } from './cli/createAdmin.js';
import { createApp } from './app.js';

validateProductionConfig(config);

const dbCtx = createDatabase(config.databaseUrl);
runMigrations(dbCtx.sqlite);
seedDatabase(dbCtx, { seedDemoUsers: config.seedDemoUsers });

// Idempotent first-boot admin bootstrap (runs ONLY if zero ADMIN accounts exist on the persistent volume)
if (
  config.bootstrapAdminEmail &&
  config.bootstrapAdminPassword &&
  config.bootstrapAdminName
) {
  const adminCount = (
    dbCtx.sqlite
      .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'ADMIN' AND is_demo_account = 0")
      .get() as { cnt: number }
  ).cnt;
  if (adminCount === 0) {
    const created = createPrivilegedAccount(dbCtx, {
      email: config.bootstrapAdminEmail,
      password: config.bootstrapAdminPassword,
      displayName: config.bootstrapAdminName,
      role: 'ADMIN',
    });
    console.log(`Initial ADMIN provisioned on persistent volume: id=${created.id}, email=${created.email}`);
  }
}

const app = createApp(dbCtx);

const server = serve(
  {
    fetch: app.fetch,
    port: config.port,
    hostname: '0.0.0.0',
  },
  (info) => {
    console.log(
      `Teachers Kingdom v2.0 server listening on http://${info.address}:${info.port} (env=${config.nodeEnv}, staticWeb=${config.serveStaticWeb ? 'enabled' : 'disabled'}, demoAccounts=${config.seedDemoUsers ? 'enabled' : 'disabled'}, payments=disabled)`,
    );
  },
);

let shuttingDown = false;
function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; flushing SQLite WAL checkpoint and closing server...`);
  server.close(() => {
    dbCtx.close();
    process.exit(0);
  });
  // Ensure process does not hang if keep-alive sockets linger during container sleep/restart
  setTimeout(() => {
    dbCtx.close();
    process.exit(0);
  }, 4000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
