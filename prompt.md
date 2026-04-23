# Prompt: BIROE v2 Intelligence Dashboard UI

**Context**: You are building the Frontend for the "Betting Intelligence & Risk Optimization Engine" (BIROE v2). The backend API is ready (documented in `API_DOCUMENTATION.md`). Redux and Saga flows are already established. Your task is to build a premium, executive-grade UI that maps this intelligence data into high-conversion visualizations.in react and react bootstrap and look in the package.json file to have a knowledge which ui library is used. do not use tailwind css as it is not configured in the project.

---

### 🎨 Design Aesthetic: "The Financial Command Center"
- **Style**: Modern Dark Mode with Glassmorphism.
- **Typography**: Clean Sans-Serif (Inter or Outfit). High-level metrics should feel "numeric and precise."
- **Color Palette**: 
    - **Base**: Deep Charcoal (#0B0E14) with subtle card borders (#1F2937).
    - **Neutral**: Slate Gray for secondary text.
    - **Profit/Safe**: Emerald Green (#10B981) with a soft outer glow.
    - **Risk/Loss**: Vibrant Ruby/Red (#EF4444) for loss makers and high-risk alerts.
    - **Intelligence**: Electric Violet/Purple (#8B5CF6) for AI-generated stories.

---

### 📑 Page 1: Global Executive Discovery (The Front Page)
1.  **Search Bar (Hero)**: A centered, glowing search bar for "Investigate User." Supports keyboard shortcuts (Cmd+K).
2.  **Top Movers Grid**:
    - **Two Side-by-Side Panels**: "Top Alpha Users" (Profit) vs "High Risk Exposure" (Loss).
    - **Metric Cards**: Display Name, Username, P&L (with color trending), and Stake. 
    - **Interaction**: Clicking a row navigates to the `/user/:id` Dossier.
3.  **Platform Health Ticker**: A scrolling or static bar showing total Betfair % across the platform and total current liability.

### 📑 Page 2: The Intelligence Dossier (User Deep Dive)
1.  **User Header**: 
    - Basic Info (Username, Role, Current Betfair %).
    - **Action Buttons**: "Refresh Performance Analysis" and "Trigger Behavioral Profile."
2.  **The AI Insight Terminal (Center Piece)**:
    - A dedicated terminal-style card with an Electric Violet border.
    - Displays the **10-15 line AI Story**. Text should use a "Typewriter" animation or smooth fade-in for effect.
3.  **Hierarchical Performance Map**:
    - An accordion or nested table showing Performance: **Sport > League > Market**.
    - Each level should show PL, ROI, and Stake.
4.  **Behavioral Memory Graph**:
    - A Bar or Line chart using the `TimeFrameAnalytics` data showing PL vs Stake over time.
    - Highlight anomalies (Bursts) with small tooltips.

---

### ⚙️ Technical Mapping (Redux/Saga)
- **Rankings**: Map `GET /api/analytics/global/rankings` to your `movers` state. Use the `sortBy` and `order` query params for the table headers.
- **Search**: Connect the search bar to `GET /api/analytics/search`. Show a dropdown of results with quick-glance stats.
- **Dossier**: Map `GET /api/analytics/user/:userId/dossier` to a central `currentUserDossier` state.
    - `data.hierarchy.sports` -> Maps to the Sport Accordion.
    - `data.behavioral.recentTimeframes` -> Maps to the Behavioral Graph.
    - `data.intelligence.latestExecution` -> The primary source for the Intelligence Terminal.
- **Analysis Buttons**:
    - Trigger `triggerPerformanceAnalysis` (POST) and `triggerBehavioralAnalysis` (POST).
    - **Loading State**: Show a "Brain Processing..." animation while the AI generates the new 10-15 line story.

---

### 🚀 Premium Polish
- **Micro-animations**: Subtle hover-lift on cards.
- **Gradients**: Use linear-gradients for risk-score meters (Red to Green).
- **Empty States**: If no AI insight is available, show a "Generate Analysis" call-to-action button that triggers the API.
