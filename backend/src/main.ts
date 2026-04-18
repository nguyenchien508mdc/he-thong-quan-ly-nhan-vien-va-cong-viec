// backend/src/app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import database from './config/database';
import routes from './routes';
import middlewares from './middlewares';
import logger from './utils/logger';

import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

// --------------------
// Global Middleware
// --------------------
app.use(helmet()); // Bảo vệ HTTP headers
app.use(cors());   // Cho phép CORS
app.use(express.json()); // Parse JSON body
app.use(express.urlencoded({ extended: true })); // Parse form-urlencoded

const uploadPath = path.resolve(process.env.UPLOAD_PATH || './uploads');

// Tạo folder nếu chưa tồn tại
if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
}

// Serve folder upload để frontend truy cập file
app.use('/uploads', express.static(uploadPath));

// Logging middleware (request/response)
app.use(middlewares.logger.morganMiddleware);

// --------------------
// Rate Limiting
// --------------------
// Bạn có thể dùng rate limiter global cho tất cả API
app.use(middlewares.rateLimit.apiRateLimiter);

// --------------------
// Database connection
// --------------------
try {
    database.connect();
    logger.info('✅ Database connected');
} catch (err) {
    logger.error('❌ Database connection failed:', err);
    process.exit(1);
}

// --------------------
// Routes
// --------------------
app.use('/api', routes);

// --------------------
// Health check
// --------------------
app.get('/health', (_req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// --------------------
// 404 handler
// --------------------
app.use((_req, res) => {
    res.status(404).json({ message: 'Not Found' });
});

// --------------------
// Error handling (must be after all routes)
// --------------------
app.use(middlewares.error.errorHandler);

// --------------------
// Start server
// --------------------
const server = app.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT}`);
    console.log(`✅ Server is running at http://localhost:${PORT}`);
});

// --------------------
// Graceful shutdown
// --------------------
process.on('SIGTERM', async () => {
    logger.info('SIGTERM signal received: closing HTTP server');
    server.close(async () => {
        logger.info('HTTP server closed');
        await database.close();
        process.exit(0);
    });
});

process.on('SIGINT', async () => {
    logger.info('SIGINT signal received: closing HTTP server');
    server.close(async () => {
        logger.info('HTTP server closed');
        await database.close();
        process.exit(0);
    });
});

export default app;