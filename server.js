import app from "./src/app.js";
import connectDB from "./src/config/database.js";
import mongoose from "mongoose";
import config from "./src/config/config.js";

const PORT = config.PORT || 3000;

async function startServer() {
    await connectDB();

    const server = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });

    const gracefulShutdown = () => {
        console.log("Shutting down gracefully...");
        server.close(async () => {
            console.log("HTTP server closed.");
            await mongoose.connection.close();
            console.log("DB connection closed.");
            process.exit(0);
        });
    };

    process.on("SIGTERM", gracefulShutdown);
    process.on("SIGINT", gracefulShutdown);
}

startServer();