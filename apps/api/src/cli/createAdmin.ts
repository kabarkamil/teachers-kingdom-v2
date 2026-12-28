import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { CONSENT_TYPES } from '@tk/shared';
import { config } from '../config.js';
import { createDatabase, runMigrations, type DbContext } from '../db/connection.js';
import { hashPassword } from '../security/password.js';

const privilegedAccountSchema = z.object({
  email: z.string().trim().email('Geçerli bir e-posta adresi girin.'),
  displayName: z.string().trim().min(2, 'Görünen ad en az 2 karakter olmalıdır.').max(80),
  role: z.enum(['ADMIN', 'TEACHER']).default('ADMIN'),
  password: z.string(),
});

const RESERVED_DEMO_EMAILS = new Set([
  'admin@teacherskingdom.local',
  'kamil@teacherskingdom.local',
  'student@teacherskingdom.local',
  'minor@teacherskingdom.local',
]);

export function validateStrongPassword(password: string): string[] {
  const issues: string[] = [];
  if (password.length < 12) {
    issues.push('Şifre en az 12 karakter olmalıdır.');
  }
  if (!/[A-Z]/.test(password)) {
    issues.push('Şifre en az bir büyük harf (A-Z) içermelidir.');
  }
  if (!/[a-z]/.test(password)) {
    issues.push('Şifre en az bir küçük harf (a-z) içermelidir.');
  }
  if (!/[0-9]/.test(password)) {
    issues.push('Şifre en az bir rakam (0-9) içermelidir.');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    issues.push('Şifre en az bir özel karakter (!@#$%^&* vb.) içermelidir.');
  }
  const lower = password.toLowerCase();
  if (lower.includes('demo') || lower.includes('password123') || lower.includes('teacherskingdom')) {
    issues.push('Şifre tahmin edilebilir veya demo kelimeler içeremez.');
  }
  return issues;
}

export interface CreatePrivilegedAccountInput {
  email: string;
  password: string;
  displayName: string;
  role?: 'ADMIN' | 'TEACHER';
}

export function createPrivilegedAccount(
  ctx: DbContext,
  input: CreatePrivilegedAccountInput,
): { id: string; email: string; displayName: string; role: 'ADMIN' | 'TEACHER' } {
  const parsed = privilegedAccountSchema.safeParse({
    ...input,
    role: input.role ?? 'ADMIN',
  });
  if (!parsed.success) {
    throw new Error(
      `Geçersiz hesap bilgileri: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`,
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  if (RESERVED_DEMO_EMAILS.has(normalizedEmail) || normalizedEmail.endsWith('.local')) {
    throw new Error(
      'Demo veya .local uzantılı e-posta adresi ile gerçek yönetici/öğretmen hesabı oluşturulamaz.',
    );
  }

  const pwIssues = validateStrongPassword(parsed.data.password);
  if (pwIssues.length > 0) {
    throw new Error(`Zayıf şifre reddedildi:\n- ${pwIssues.join('\n- ')}`);
  }

  const existing = ctx.sqlite
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail);
  if (existing) {
    throw new Error(`Bu e-posta adresi zaten kayıtlı: ${normalizedEmail}`);
  }

  const id = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  ctx.sqlite.exec('BEGIN');
  try {
    ctx.sqlite
      .prepare(
        `INSERT INTO users (
          id, email, password_hash, display_name, role, is_minor,
          ui_locale, active_language_code, active_level_code, english_accent,
          theme, status, is_demo_account, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 0, 'tr', 'de-for-tr', 'A1', 'British English', 'light', 'ACTIVE', 0, ?, ?)`,
      )
      .run(
        id,
        normalizedEmail,
        hashPassword(parsed.data.password),
        parsed.data.displayName,
        parsed.data.role,
        now,
        now,
      );

    const insertConsent = ctx.sqlite.prepare(
      'INSERT INTO user_consents (id, user_id, consent_type, granted, updated_at) VALUES (?, ?, ?, 0, ?)',
    );
    for (const ct of CONSENT_TYPES) {
      insertConsent.run(`cns_${crypto.randomUUID().slice(0, 12)}`, id, ct, now);
    }

    ctx.sqlite.exec('COMMIT');
  } catch (err) {
    ctx.sqlite.exec('ROLLBACK');
    throw err;
  }

  return {
    id,
    email: normalizedEmail,
    displayName: parsed.data.displayName,
    role: parsed.data.role,
  };
}

export function purgeDemoAccounts(ctx: DbContext): {
  removedCount: number;
  removedEmails: string[];
} {
  const rows = ctx.sqlite
    .prepare('SELECT id, email FROM users WHERE is_demo_account = 1')
    .all() as Array<{ id: string; email: string }>;

  if (rows.length === 0) {
    return { removedCount: 0, removedEmails: [] };
  }

  ctx.sqlite.exec('BEGIN');
  try {
    ctx.sqlite.prepare('DELETE FROM users WHERE is_demo_account = 1').run();
    ctx.sqlite.exec('COMMIT');
  } catch (err) {
    ctx.sqlite.exec('ROLLBACK');
    throw err;
  }

  return {
    removedCount: rows.length,
    removedEmails: rows.map((r) => r.email),
  };
}

// Direct CLI execution:
//   ADMIN_EMAIL=you@teacherskingdom.com ADMIN_PASSWORD='...' ADMIN_NAME='Kamil Kabar' ADMIN_ROLE=ADMIN npm run create-admin [-- --purge-demos]
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const email = process.env.ADMIN_EMAIL ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  const displayName = process.env.ADMIN_NAME ?? '';
  const role = (process.env.ADMIN_ROLE ?? 'ADMIN').toUpperCase() as 'ADMIN' | 'TEACHER';
  const shouldPurgeDemos = process.argv.includes('--purge-demos');

  if (!email || !password || !displayName) {
    console.error(
      'Kullanım: ADMIN_EMAIL, ADMIN_PASSWORD ve ADMIN_NAME ortam değişkenlerini tanımlayın.\n' +
        'İsteğe bağlı: ADMIN_ROLE=ADMIN|TEACHER ve --purge-demos bayrağı.',
    );
    process.exit(1);
  }

  const ctx = createDatabase(config.databaseUrl);
  try {
    runMigrations(ctx.sqlite);
    const created = createPrivilegedAccount(ctx, { email, password, displayName, role });
    console.log(
      `Güvenli hesap oluşturuldu: id=${created.id}, email=${created.email}, role=${created.role}, is_demo_account=0`,
    );
    if (shouldPurgeDemos) {
      const purged = purgeDemoAccounts(ctx);
      console.log(`Temizlenen demo hesap sayısı: ${purged.removedCount}`);
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  } finally {
    ctx.close();
  }
}
