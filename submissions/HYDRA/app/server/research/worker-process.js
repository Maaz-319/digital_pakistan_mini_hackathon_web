'use strict';

/**
 * Standalone research worker. Runs the same scheduler as the API process but
 * without serving HTTP, so research can be deployed separately:
 *
 *   npm run worker
 *
 * The advisory lock in the scheduler guarantees that only one process runs
 * research at a time, even if both the API and this worker are running.
 */

const logger = require('../lib/logger');
const scheduler = require('./scheduler');

let stopping = false;

async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  logger.info(`Research worker received ${signal}; shutting down.`);
  await scheduler.stop();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

scheduler.start().catch((error) => {
  logger.error(`Research worker failed to start: ${error.message}`);
  process.exit(1);
});
