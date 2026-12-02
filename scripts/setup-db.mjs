import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL ortam değişkeni bulunamadı.');
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  const client = await pool.connect();
  try {
    const schemaSql = fs.readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(process.cwd(), 'db', 'seed.sql'), 'utf8');

    console.log('Şema uygulanıyor...');
    await client.query(schemaSql);
    console.log('Seed verileri yükleniyor...');
    await client.query(seedSql);
    console.log('Veritabanı kurulumu başarıyla tamamlandı!');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Veritabanı kurulum hatası:', err);
  process.exit(1);
});
