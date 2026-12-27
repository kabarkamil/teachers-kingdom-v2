import { createDatabase, runMigrations } from './connection.js';
import { seedDatabase } from './seed.js';

const ctx = createDatabase();
runMigrations(ctx.sqlite);
seedDatabase(ctx);
ctx.close();
console.log('Migrations and seed completed successfully.');
