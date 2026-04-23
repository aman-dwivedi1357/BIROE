# BIROE v2: Project Purpose & Philosophy

This document serves as the "North Star" for the Betting Intelligence & Risk Optimization Engine (BIROE) v2. It outlines the core objectives, the hierarchy of intelligence, and the specific mandate for the AI layer.

## 🎯 Primary Objective: Financial Risk Optimization (Recommendation-Only)
The primary purpose of this application is to **analyze platform risk exposure** and provide dynamic **recommendations** for adjusting the `betfairPercentage` for users based on their historical performance.

1.  **Consistent Winners**: If a user is consistently winning across specific sports, leagues, or markets, the system will **recommend an increase** in their `betfairPercentage`.
2.  **Consistent Losers**: If a user is consistently losing, the system will **recommend a decrease** in their `betfairPercentage`.

> [!IMPORTANT]
> **No Automated Execution**: The system must **never** automatically update the live user settings on the betting server. It generates suggestions for human administrators (Directors) to review and approve via the dashboard.

## 📊 Secondary Objective: Behavioral Tracking
The system tracks user behavior (login patterns, IP switching, activity bursts) to build a comprehensive "Behavioral Memory."
*   **Mandate**: Behavioral data is for **tracking and analysis only**. 
*   **Constraint**: The system should **NOT** perform any automated risk actions (like adjusting Betfair %) based solely on behavior. These insights are reserved for generic AI analysis and human review.

## 🧠 The Intelligence Hierarchy

### L1 & L2: The Analytical Layer
- **Performance Analysis**: Real-time and historical aggregation of P&L, Stake, and Costs across Dimensions (Market, Event, League, Sport, TimeFrames).
- **Behavioral Analysis**: Collection of telemetry (IPs, sessions, device data).

### L3: The Rule Engine
- Evaluates rules defined in `rules.json`.
- Segregates outcomes into **Recommendations** (for performance-based rules) and **Observations** (for behavioral-based rules).

### L4: The AI Interpretation Layer (The Final Stage)
The AI layer's job is to translate complex JSON/Analytical data into simple, actionable English for human operators.

#### 1. Performance AI Analysis
- **Input**: User's P&L data across hierarchies.
- **Output**: A clear recommendation on whether to increase or decrease the `betfairPercentage`, explaining *why* based on specific winning or losing streaks.

#### 2. Behavioral AI Analysis
- **Input**: Recorded behavioral data and patterns.
- **Output**: A generic analysis of the user’s habits and "naturalness" of play.

---
> [!NOTE]
> All future developments, especially in the AI and Rule Engine layers, must adhere to this strict separation of **Action (Performance)** vs. **Tracking (Behavior)**.
