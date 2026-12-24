/** Imported first, because db.ts opens the database as soon as it is loaded. */
import { archiveSamples } from './archive.ts';

try {
  const dir = archiveSamples();
  if (dir) console.log(`Sample data is off. The earlier database was moved to ${dir}`);
} catch {
  console.error('The earlier database is in use. Stop the running server first, then start again.');
  process.exit(1);
}
