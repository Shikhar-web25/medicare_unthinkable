import fs from 'node:fs';
import path from 'node:path';
import { createPool, closePool } from './index.js';

async function migrate() {
  const sqlPath = path.resolve(process.cwd(), 'drizzle', '0001_medical_records.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const pool = createPool();
  await pool.query(sql);
  const res = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
  );
  console.log('Applied 0001_medical_records.sql. Public tables:', res.rows.map((r: any) => r.table_name));
  await closePool();
}

migrate().catch(async (err) => {
  console.error('Migration failed:', err);
  await closePool();
  process.exit(1);
});
