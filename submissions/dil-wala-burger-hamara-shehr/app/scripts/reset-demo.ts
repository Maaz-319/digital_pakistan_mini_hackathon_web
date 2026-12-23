/** Wipes the local database and creates fresh demo data. Uploaded photos are left in place. */
import { rmSync } from 'node:fs';
import { config } from '../server/src/config.ts';

try {
  for (const s of ['', '-wal', '-shm']) rmSync(config.dbFile + s, { force: true });
} catch {
  console.error('The database is in use. Stop the running server first, then run this again.');
  process.exit(1);
}
const { seed } = await import('../server/src/seed.ts');
seed();
console.log('Fresh demo data created. Start the app with "npm start" or "npm run dev".');
