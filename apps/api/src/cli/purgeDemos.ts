import { config } from '../config.js';
import { createDatabase, runMigrations } from '../db/connection.js';
import { purgeDemoAccounts } from './createAdmin.js';

const ctx = createDatabase(config.databaseUrl);
try {
  runMigrations(ctx.sqlite);
  const res = purgeDemoAccounts(ctx);
  console.log(
    res.removedCount > 0
      ? `Toplam ${res.removedCount} demo hesabı ve ilişkili oturumları temizlendi: ${res.removedEmails.join(', ')}`
      : 'Veritabanında temizlenecek demo hesabı bulunamadı.',
  );
} finally {
  ctx.close();
}
