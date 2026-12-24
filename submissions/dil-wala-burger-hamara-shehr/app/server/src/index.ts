import './start.ts';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';
import { createApp } from './app.ts';
import { ROOT, config } from './config.ts';
import { get } from './db.ts';
import { ensureAdmin, seed, seedClean, seedReference, topUpCities } from './seed.ts';
import { sweepUnconfirmed } from './services/complaints.ts';

const portInUse = () => {
  console.error(`Port ${config.port} is already in use. Stop the other program first (Ctrl+C in its window), or set PORT to another number.`);
  process.exit(1);
};
/** Windows lets two programs share a port when they listen on different addresses, and the browser could then open the older one. */
const answers = (host: string) =>
  new Promise<boolean>((done) => {
    const s = connect({ port: config.port, host, timeout: 400 });
    const end = (used: boolean) => { s.destroy(); done(used); };
    s.once('connect', () => end(true)).once('error', () => end(false)).once('timeout', () => end(false));
  });
if ((await Promise.all(['127.0.0.1', '::1'].map(answers))).includes(true)) portInUse();

if (!get('SELECT 1 FROM departments')) {
  if (config.sampleData) {
    seed();
    console.log('Created the sample data.');
  } else if (config.demoMode) {
    seedClean();
    console.log('Created a clean database with one administrator.');
  } else seedReference();
} else if (config.sampleData && !get("SELECT 1 FROM users WHERE email = 'citizen@demo.example'")) {
  // The site was started without samples before. They are added beside whatever is there, each one marked as a demo record.
  try {
    seed();
    console.log('Added the sample data.');
  } catch (e) {
    // For example when an area or department was renamed. Nothing is half-added, and the site works without samples.
    console.warn(`The sample data was not added: ${(e as Error).message}`);
  }
} else if (config.sampleData) {
  const added = topUpCities();
  if (added) console.log(`Added ${added} sample reports for cities outside Lahore.`);
}
ensureAdmin();
sweepUnconfirmed();
setInterval(sweepUnconfirmed, 10 * 60_000).unref();

const server = createApp().listen({ port: config.port, host: config.host }, () => {
  const built = existsSync(resolve(ROOT, 'dist/index.html'));
  console.log(`Hamara Shehr ${built ? '' : 'API '}is running at http://localhost:${config.port}`);
});
server.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code === 'EADDRINUSE') portInUse();
  console.error(e);
  process.exit(1);
});
