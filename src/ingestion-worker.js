import dotenv from 'dotenv';
import connectDB from './config/database.js';
import connectKafka from './config/kafka.js';
import { startIngestion } from './modules/ingestion/kafkaConsumer.js';
import logger from './config/logger.js';

dotenv.config();

const startWorker = async () => {
  logger.info('Starting Background Worker...');
  
  // Connect to DB
  await connectDB();
  
  // Connect to Kafka
  await connectKafka();
  
  // Start Consumer
  await startIngestion();
  
  logger.info('Worker Processes Initialized Successfully');
};

startWorker().catch(err => {
  logger.error(`Worker startup failed: ${err.message}`);
  process.exit(1);
});
