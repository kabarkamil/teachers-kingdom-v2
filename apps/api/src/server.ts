import { serve } from '@hono/node-server';
import { config, validateProductionConfig } from './config.js';
import { createDatabase, runMigrations } from './db/connection.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

validateProductionConfig(config);

const dbCtx = createDatabase(config.databaseUrl);
runMigrations(dbCtx.sqlite);
seedDatabase(dbCtx, { seedDemoUsers: config.seedDemoUsers });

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
