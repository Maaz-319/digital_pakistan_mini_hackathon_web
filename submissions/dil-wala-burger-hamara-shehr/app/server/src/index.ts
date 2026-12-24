import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app.ts';
import { ROOT, config } from './config.ts';
import { get } from './db.ts';
import { ensureAdmin, seed, seedReference, topUpCities } from './seed.ts';
import { sweepUnconfirmed } from './services/complaints.ts';

if (!get('SELECT 1 FROM departments')) {
  if (config.demoMode) {
    seed();
    console.log('Created the demonstration data.');
  } else seedReference();
} else if (config.demoMode) {
  const added = topUpCities();
  if (added) console.log(`Added ${added} demonstration reports for cities outside Lahore.`);
}
ensureAdmin();
sweepUnconfirmed();
setInterval(sweepUnconfirmed, 10 * 60_000).unref();

const server = createApp().listen(config.port, () => {
  const built = existsSync(resolve(ROOT, 'dist/index.html'));
  console.log(`Hamara Shehr ${built ? '' : 'API '}is running at http://localhost:${config.port}`);
});
server.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${config.port} is already in use. Set PORT to another number.` : e);
  process.exit(1);
});
