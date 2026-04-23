# Betting Intelligence & Risk Optimization Engine

A production-grade backend for real-time betting analysis, risk evaluation, and user metrics aggregation.

## Tech Stack
- **Node.js** (Javascript ESM)
- **Express**: API Layer
- **MongoDB (Mongoose)**: Metrics and Rules Storage
- **Redis (ioredis)**: Fast Caching and Event Bus
- **Kafka (kafkajs)**: Real-time Bet Ingestion
- **Winston**: Advanced Logging

## Component Architecture
- **API Server** (`src/app.js`): Handles rankings, metrics retrieval, and rule management.
- **Worker Process** (`src/worker.js`): Consumes bet events from Kafka, buffers them (3s), and aggregates metrics.
- **Rule Engine** (`src/modules/rules/`): Evaluates user behavior against dynamic conditions.

## Project Structure
```text
src/
├── config/             # Database, Redis, Kafka, Logger configurations
├── models/             # Mongoose schemas
├── modules/
│   ├── ingestion/      # Kafka consumer with micro-batching
│   ├── aggregation/    # User metrics update logic
│   ├── metrics/        # Real-time calculator utility
│   └── rules/          # Logic-based rule evaluation
├── routes/             # API endpoints
├── app.js              # API Entry point
└── worker.js           # Worker Entry point
```

## Setup & Running

### 1. Prerequisites
Ensure you have the following running:
- MongoDB (default: `localhost:27017`)
- Redis (default: `localhost:6379`)
- Kafka (default: `localhost:9092`)

### 2. Environment Setup
Configure your `.env` file (see `.env` template):
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/betting-engine 
REDIS_URL=redis://localhost:6379
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=betting-engine
KAFKA_GROUP_ID=betting-worker-group
```

### 3. Installation
```bash
npm install
```

### 4. Running the Engine
You need to run both the API server and the Worker process.

**Run UI Server:**
```bash
npm run dev:app
```

**Run Kafka Worker:**
```bash
npm run dev:worker
```

## API Documentation

### Users
- `GET /api/users`: Returns ranked user list by total profit.
- `GET /api/users/:id`: Returns detailed metrics for a specific user.

### Rules
- `POST /api/rules`: Create or update a rule.
  - Body: `{ "name": "High Stake Alert", "conditions": [{ "field": "totalStake", "operator": "gt", "value": 10000 }], "action": "alert" }`
- `GET /api/rules`: List all active rules.

## Data Models
- **UserAggregate**: Stores aggregated performance metrics (profit, ROI, stake).
- **UserInsight**: Captured alerts or patterns detected by the rule engine.
- **Rule**: Configuration for identifying specific risk profiles.
