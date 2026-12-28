import { config } from '../config.js';
import { createDatabase, runMigrations } from './connection.js';
import { seedDatabase } from './seed.js';

const ctx = createDatabase(config.databaseUrl);
runMigrations(ctx.sqlite);
seedDatabase(ctx, { seedDemoUsers: config.seedDemoUsers });
ctx.close();
console.log(
  `Migrations and seed completed successfully (demoAccounts=${config.seedDemoUsers ? 'enabled' : 'disabled'}).`,
);
