import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
const LOCAL_MONGO_URI = 'mongodb://127.0.0.1:27017/skillpath-ai';
const connectDB = async () => {
    const primaryUri = process.env.MONGO_URI || LOCAL_MONGO_URI;
    try {
        const conn = await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 5000 });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    }
    catch (error) {
        if (primaryUri !== LOCAL_MONGO_URI) {
            console.warn(`Primary MongoDB connection failed (${error.message}). Falling back to local MongoDB...`);
            try {
                const localConn = await mongoose.connect(LOCAL_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
                console.log(`MongoDB Connected (Local Fallback): ${localConn.connection.host}`);
                return;
            }
            catch (localError) {
                console.error(`Local MongoDB Fallback Error: ${localError.message}`);
            }
        }
        else {
            console.error(`Error: ${error.message}`);
        }
        process.exit(1);
    }
};
export default connectDB;
