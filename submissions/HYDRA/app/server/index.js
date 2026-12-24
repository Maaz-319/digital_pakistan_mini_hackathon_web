'use strict';

const app = require('./app');
const config = require('./config');
const logger = require('./lib/logger');
const { closePool } = require('./db/pool');
const scheduler = require('./research/scheduler');

const server = app.listen(config.port, () => {
  logger.info(`HisaabHub listening on http://localhost:${config.port} (${config.env})`);
});

if (config.research.workerEnabled) {
  scheduler.start().catch((error) => {
    logger.error(`Research scheduler failed to start: ${error.message}`);
  });
} else {
  logger.info('Research worker disabled (RESEARCH_WORKER_ENABLED=false).');
}

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Received ${signal}; shutting down.`);
  await scheduler.stop();
  server.close(async () => {
    try {
      await closePool();
    } catch (error) {
      logger.error(`Error closing database pool: ${error.message}`);
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
