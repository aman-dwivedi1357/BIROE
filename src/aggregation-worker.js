import cron from 'node-cron';
import connectDB from './config/database.js';
import { createSnapshots } from './services/snapshotService.js';
import logger from './config/logger.js';
import dotenv from 'dotenv';

dotenv.config();

const startAggregationWorker = async () => {
  logger.info('Starting Aggregation Worker (Snapshot & Intelligence Engine)...');
  
  await connectDB();

  // Schedule Hourly Snapshots
  cron.schedule('0 * * * *', () => {
    logger.info('Cron: Triggering Hourly Snapshot');
    createSnapshots('1h');
  });

  // Schedule Daily Snapshots (Midnight)
  cron.schedule('0 0 * * *', () => {
    logger.info('Cron: Triggering Daily Snapshot');
    createSnapshots('24h');
  });

  // For testing purposes, we can add a 5-minute snapshot or a manual trigger
  logger.info('Aggregation Worker Initialized. Snapshots scheduled.');
};

startAggregationWorker().catch(err => {
  logger.error(`Aggregation Worker failed: ${err.message}`);
  process.exit(1);
});
