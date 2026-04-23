import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';

dotenv.config();

const runHealthCheck = async () => {
    console.log('\n🔍 --- BIROE v2: AI HEALTH CHECK ---');
    
    if (!process.env.GENAI_API_KEY) {
        console.error('❌ ERROR: GENAI_API_KEY is missing in .env');
        return;
    }

    const genAI = new GoogleGenerativeAI(process.env.GENAI_API_KEY.trim());
    const model = genAI.getGenerativeModel({ model: "gemma-3-1b-it" });

    try {
        process.stdout.write('📡 Connecting to Gemini 2.0 Flash... ');
        const result = await model.generateContent("Say 'Connection Healthy'");
        const response = await result.response;
        console.log('✅ SUCCESS');
        console.log('📝 AI Response:', response.text().trim());
        console.log('--------------------------------------\n');
    } catch (e) {
        console.log('❌ FAILED');
        console.error('\n🔴 DIAGNOSIS:');
        if (e.message.includes('Quota exceeded')) {
            console.error('   Your API key has hit the free-tier rate limit.');
            console.error('   Please wait 60 seconds and try again.');
        } else if (e.message.includes('404')) {
            console.error('   Model "gemini-2.0-flash" not found for this key.');
        } else {
            console.error(`   ${e.message}`);
        }
        console.log('\n');
    }
};

runHealthCheck();
