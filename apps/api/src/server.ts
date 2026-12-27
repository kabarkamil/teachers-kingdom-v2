import { serve } from '@hono/node-server';
import { config } from './config.js';
import { createDatabase, runMigrations } from './db/connection.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

const dbCtx = createDatabase(config.databaseUrl);
runMigrations(dbCtx.sqlite);
seedDatabase(dbCtx);

const app = createApp(dbCtx);

serve(
  {
    fetch: app.fetch,
    port: config.port,
  },
  (info) => {
    console.log(`Teachers Kingdom v2.0 API listening on http://localhost:${info.port}`);
  },
);
