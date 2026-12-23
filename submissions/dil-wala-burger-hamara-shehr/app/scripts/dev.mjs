/** Runs the API and the website together. Ctrl+C stops both. */
import { spawn } from 'node:child_process';

const children = ['dev:server', 'dev:client'].map((s) => spawn(`npm run ${s}`, { stdio: 'inherit', shell: true }));
let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill();
  process.exitCode = code;
};
for (const c of children) c.on('exit', (code) => stop(code ?? 0));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
