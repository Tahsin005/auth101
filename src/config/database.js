import mongoose from "mongoose";
import config from "./config.js";

async function connectDB(retries = 5, delay = 5000) {
    while (retries > 0) {
        try {
            await mongoose.connect(config.MONGO_URI);
            console.log("Connected to DB");
            return;
        } catch (error) {
            console.error(`DB connection failed. Retries left: ${retries - 1}`, error);
            retries -= 1;
            if (retries === 0) {
                console.error("Could not connect to the database. Exiting...");
                process.exit(1);
            }
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }
}

export default connectDB;