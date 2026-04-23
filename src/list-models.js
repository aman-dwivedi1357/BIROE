import dotenv from 'dotenv';

dotenv.config();

const listAvailableModels = async () => {
    const key = process.env.GENAI_API_KEY?.trim();
    
    if (!key) {
        console.error('❌ ERROR: GENAI_API_KEY is missing in .env');
        process.exit(1);
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

    console.log('\n📡 --- BIROE v2: AI MODEL DISCOVERY ---');
    console.log(`Checking API Key: ${key.substring(0, 10)}...`);

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error('❌ API ERROR:', data.error.message);
            process.exit(1);
        }

        if (data.models && data.models.length > 0) {
            console.log(`✅ SUCCESS: Found ${data.models.length} accessible models.\n`);
            
            // Format table header
            console.log(`${'MODEL NAME'.padEnd(45)} | ${'METHODS'}`);
            console.log('-'.repeat(70));

            data.models.forEach(m => {
                const name = m.name.replace('models/', '');
                const methods = m.supportedGenerationMethods.join(', ');
                
                // Highlight models that support content generation
                if (methods.includes('generateContent')) {
                    console.log(`✨ ${name.padEnd(42)} | ${methods}`);
                } else {
                    console.log(`   ${name.padEnd(42)} | ${methods}`);
                }
            });

            console.log('\n💡 TIP: Models marked with ✨ support the "generateContent" method used by our engine.');
        } else {
            console.log('❓ No models returned. Check if the Generative Language API is enabled.');
        }

        console.log('--------------------------------------\n');
    } catch (err) {
        console.error('❌ FAILED:', err.message);
    }
};

listAvailableModels();
