/**
 * Runs before the database is opened. When sample data is off, a database that still holds sample reports is moved
 * to data/archive-<date>/ together with its photos, so the site starts clean and nothing is lost.
 */
import { existsSync, mkdirSync, renameSync, rmdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR, UPLOAD_DIR, config, renewSessions } from './config.ts';

export function archiveSamples(): string | null {
  if (config.sampleData || !existsSync(config.dbFile)) return null;
  const old = new DatabaseSync(config.dbFile);
  let samples = false;
  try {
    samples = Boolean(old.prepare('SELECT 1 FROM complaints WHERE is_demo = 1 LIMIT 1').get());
    // Everything still in the write-ahead log goes into the main file before it moves.
    if (samples) old.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  } catch {
    // Not one of our databases yet: db.ts creates the tables.
  } finally {
    old.close();
  }
  if (!samples) return null;
  const dir = resolve(DATA_DIR, `archive-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`);
  mkdirSync(dir, { recursive: true });
  // The database goes first: if another program has it open, nothing else has moved yet.
  try { renameSync(config.dbFile, resolve(dir, basename(config.dbFile))); } catch (e) { rmdirSync(dir); throw e; }
  for (const file of [`${config.dbFile}-wal`, `${config.dbFile}-shm`, UPLOAD_DIR]) if (existsSync(file)) renameSync(file, resolve(dir, basename(file)));
  mkdirSync(UPLOAD_DIR, { recursive: true });
  renewSessions();
  return dir;
}
