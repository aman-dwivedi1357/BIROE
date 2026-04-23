import mongoose from 'mongoose';
import { processBatch } from './modules/aggregation/aggregationService.js';
import { User, MarketSettled } from './models/main-betting-server-db-models.js';
import { MarketAnalytics } from './models/AnalyticsModels.js';
import RuleExecution from './models/RuleExecution.js';
import dotenv from 'dotenv';

dotenv.config();

const testEngine = async () => {
    try {
        console.log('\n🚀 --- BIROE v2: FULL ENGINE TEST ---');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // 1. Prepare/Mock a User with role 7
        let testUser = await User.findOne({ username: 'test_rule_user' });
        if (!testUser) {
            console.log('🏗️  Creating test user profile...');
            testUser = await User.create({
                name: 'Test Rule User',
                username: 'test_rule_user',
                password: 'password123',
                role: 7,
                casino: [0],
                WhitelabelB2CFirstTimeLogin: true,
                sportShares: 10,
                betFairPercentage: 20,
                currency: { value: "1" }
            });
        }
        const userId = testUser._id.toString();

        // 2. Mock a Kafka Event (High Profit Spike)
        const mockEvent = {
            _topic: 'bet-events',
            userId,
            marketId: new mongoose.Types.ObjectId(),
            eventId: new mongoose.Types.ObjectId(),
            leagueId: new mongoose.Types.ObjectId(),
            sportId: new mongoose.Types.ObjectId(),
            stake: 100000,
            pl: 75000, // This will trigger profit spike and win rate rules
            liability: 0,
            betFairPercentage: 2,
            selectionType: 'back',
            currency: { value: "1" },
            createdAt: new Date()
        };

        console.log('⚙️  Processing mock Kafka event... (This will invoke Rule Engine & AI)');
        await processBatch([mockEvent]);

        // 3. Retrieve results from DB
        const execution = await RuleExecution.findOne({ userId }).sort({ createdAt: -1 });

        console.log('\n📊 --- RESULTS ---');
        if (execution) {
            console.log(`✅ Rules Triggered: ${execution.matchedRules.map(r => r.ruleName).join(', ')}`);
            console.log(`💡 AI RECOMMENDATION: ${execution.newBetfairPercentage}% Betfair Percentage`);
            
            console.log('\n🧠 --- AI PERFORMANCE ANALYSIS ---');
            console.log(execution.performanceInsight || 'AI script pending or error.');

            console.log('\n👤 --- AI BEHAVIORAL PROFILE ---');
            console.log(execution.behavioralInsight || 'AI script pending or error.');
        } else {
            console.log('❌ No rules matched. Try increasing the PL in the mock event.');
        }

        console.log('\n--- TEST COMPLETE ---');
        process.exit(0);
    } catch (err) {
        console.error('❌ TEST FAILED:', err.message);
        process.exit(1);
    }
};

testEngine();
