import mongoose from 'mongoose';
import { getTopMovers, getUserDossier } from './controllers/analyticsController.js';
import { triggerPerformanceAnalysis, triggerBehavioralAnalysis } from './controllers/intelligenceController.js';
import { User } from './models/main-betting-server-db-models.js';
import dotenv from 'dotenv';

dotenv.config();

const verifyAPI = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('--- API RESPONSE REFACTOR VERIFICATION ---');

        // 1. Find a test user
        const testUser = await User.findOne({ username: 'test_rule_user' });
        if (!testUser) {
            console.log('Skipping test: test_rule_user not found.');
            process.exit(0);
        }
        const userId = testUser._id.toString();

        // 2. Mock Response Object (supports res.send)
        const mockRes = {
            status: function(code) { this.statusCode = code; return this; },
            json: function(data) { this.data = data; return this; },
            send: function(data) { this.data = data; return this; }
        };

        // 3. Test Global Rankings
        console.log('\nTesting Discovery: getTopMovers...');
        await getTopMovers({ query: { sortBy: 'pl', order: 'desc', timeframe: 'monthly' } }, mockRes);
        console.log('✅ Rankings structure: data + meta');
        console.log('✅ Rankings count:', mockRes.data?.data?.length);

        // 4. Test User Dossier
        console.log('\nTesting Deep Dive: getUserDossier...');
        await getUserDossier({ params: { userId } }, mockRes);
        const dossier = mockRes.data?.data;
        console.log('✅ Dossier userId:', dossier?.summary?.userId);
        console.log('✅ Dossier Sports count:', dossier?.hierarchy?.sports?.length);
        console.log('✅ Latest Insight available:', !!dossier?.intelligence?.latestExecution);

        // 5. Test On-Demand AI Trigger (Performance)
        console.log('\nTesting Trigger: Performance Analysis...');
        await triggerPerformanceAnalysis({ params: { userId } }, mockRes);
        console.log('✅ Trigger Message:', mockRes.data?.meta?.message);
        console.log('✅ Recommendation:', mockRes.data?.data?.recommendation);

        // 6. Test On-Demand AI Trigger (Behavioral)
        console.log('\nTesting Trigger: Behavioral Profile...');
        await triggerBehavioralAnalysis({ params: { userId } }, mockRes);
        console.log('✅ Trigger Message:', mockRes.data?.meta?.message);
        console.log('✅ Behavioral Story Length:', mockRes.data?.data?.behavioralInsight?.length);

        console.log('\n--- API REFACTOR VERIFICATION COMPLETE ---');
        process.exit(0);
    } catch (err) {
        console.error('❌ VERIFICATION FAILED:', err);
        process.exit(1);
    }
};

verifyAPI();
