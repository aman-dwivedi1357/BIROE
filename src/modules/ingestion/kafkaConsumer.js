import { consumer } from '../../config/kafka.js';
import logger from '../../config/logger.js';
import { processBatch } from '../aggregation/aggregationService.js';

let messageBuffer = [];
let batchTimeout = null;
const BATCH_INTERVAL = 3000; // 3 seconds

const flushBuffer = async () => {
  if (messageBuffer.length === 0) return;

  const batchToProcess = [...messageBuffer];
  messageBuffer = [];
  
  if (batchTimeout) {
    clearTimeout(batchTimeout);
    batchTimeout = null;
  }

  logger.info(`Micro-batching: Flushing ${batchToProcess.length} messages`);
  
  try {
    await processBatch(batchToProcess);
  } catch (error) {
    logger.error(`Error processing batch: ${error.message}`);
  }
};

const TOPICS = ['bet-events', 'wallet-events', 'market-events', 'user-events'];

export const startIngestion = async () => {
  for (const topic of TOPICS) {
    await consumer.subscribe({ topic, fromBeginning: false });
  }

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      try {
        const rawEvent = JSON.parse(message.value.toString());
        
        // Normalize event data
        const normalizedEvent = {
          ...rawEvent,
          _topic: topic,
          _receivedAt: new Date(),
        };

        // Validate basic requirements (e.g., userId)
        if (!normalizedEvent.userId) {
          logger.warn(`Received event without userId on topic ${topic}`);
          return;
        }

        messageBuffer.push(normalizedEvent);

        if (!batchTimeout) {
          batchTimeout = setTimeout(flushBuffer, BATCH_INTERVAL);
        }
      } catch (error) {
        logger.error(`Error parsing Kafka message on topic ${topic}: ${error.message}`);
      }
    },
  });

  logger.info(`BIROE Ingestion Service Started. Topics: ${TOPICS.join(', ')}`);
};
