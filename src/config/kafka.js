import { Kafka } from 'kafkajs';
import logger from './logger.js';
import dotenv from 'dotenv';

dotenv.config();

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID,
  brokers: process.env.KAFKA_BROKERS.split(','),
});

export const consumer = kafka.consumer({ groupId: process.env.KAFKA_GROUP_ID });

const connectKafka = async () => {
  try {
    await consumer.connect();
    logger.info('Kafka Consumer Connected');
  } catch (error) {
    logger.error(`Error connecting to Kafka: ${error.message}`);
  }
};

export default connectKafka;
export { kafka };
