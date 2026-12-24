/** Wipes the local database and starts again: only the administrator, or the sample data with SAMPLE_DATA=true. Uploaded photos are left in place. */
import { rmSync } from 'node:fs';
import { config, renewSessions } from '../server/src/config.ts';

try {
  for (const s of ['', '-wal', '-shm']) rmSync(config.dbFile + s, { force: true });
} catch {
  console.error('The database is in use. Stop the running server first, then run this again.');
  process.exit(1);
}
renewSessions();
const { seed, seedClean } = await import('../server/src/seed.ts');
if (config.sampleData) seed();
else seedClean();
console.log(`${config.sampleData ? 'Fresh sample data created' : 'Clean database created, with one administrator'}. Start the app with "npm start" or "npm run dev".`);
