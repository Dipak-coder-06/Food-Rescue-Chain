import mongoose from 'mongoose';
import { getMongoUri } from './mongoUri.js';

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(getMongoUri(), {
            serverSelectionTimeoutMS: 5000,
        });
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`❌ MongoDB Error: ${error.message}`);
        process.exit(1);
    }
};

export default connectDB;
