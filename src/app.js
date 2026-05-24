import express from 'express';
import morgan from 'morgan';
import authRouter from './routes/auth.routes.js';
import cookieParser from 'cookie-parser';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(cookieParser());

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", message: "Server is healthy" });
});

app.use("/api/auth", authRouter);

app.use((err, req, res, next) => {
    console.error("[Global Error]", err);
    res.status(err.status || 500).json({
        message: err.message || "Internal Server Error",
    });
});

export default app;