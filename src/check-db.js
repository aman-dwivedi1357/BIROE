import mongoose from 'mongoose';
import { SportSettleBet, MarketSettled, Market } from './models/main-betting-server-db-models.js';
import dotenv from 'dotenv';

dotenv.config();

const check = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to DB');

        const betSample = await SportSettleBet.findOne({ marketId: { $ne: null } });
        console.log('Sample Bet MarketId (ObjectId):', betSample?.marketId);

        if (betSample?.marketId) {
            // Check direct match in MarketSettled
            const directlyInSettled = await MarketSettled.findById(betSample.marketId);
            console.log('Found directly in MarketSettled:', !!directlyInSettled);

            // Check in Market collection
            const inMarket = await Market.findById(betSample.marketId);
            console.log('Found in Market collection:', !!inMarket);

            if (inMarket) {
                console.log('Market string ID:', inMarket.marketId);
                // Search MarketSettled by string ID
                const settledByString = await MarketSettled.findOne({ marketId: inMarket.marketId });
                console.log('Found in MarketSettled by string ID:', !!settledByString);
                if (settledByString) {
                    console.log('Market Name:', settledByString.marketName);
                }
            }
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

check();
