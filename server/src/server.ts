import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { securityHeaders, rateLimiter, sanitizeInput, preventSQLInjection, corsOptions } from './middleware/securityMiddleware';
import logger, { logInfo, logError } from './utils/logger';
import pool, { closePool } from './config/database';

// Import routes
import authRoutes from './routes/authRoutes';
import quoteRoutes from './routes/quoteRoutes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors(corsOptions));
app.use(securityHeaders);
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(sanitizeInput);
app.use(preventSQLInjection);
app.use(rateLimiter);

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/quotes', quoteRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});

// Global error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    logError('Unhandled error', err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    });
});

// Start server
const server = app.listen(PORT, () => {
    logInfo(`🚀 Server running on port ${PORT}`);
    logInfo(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
    logInfo(`🔗 Frontend URL: ${process.env.FRONTEND_URL}`);
});

// Graceful shutdown
const gracefulShutdown = async () => {
    logInfo('Shutting down gracefully...');

    server.close(async () => {
        logInfo('HTTP server closed');

        try {
            await closePool();
            logInfo('Database connections closed');
            process.exit(0);
        } catch (error) {
            logError('Error during shutdown', error);
            process.exit(1);
        }
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
        logError('Forced shutdown after timeout');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    logError('Unhandled Rejection at:', { promise, reason });
});

export default app;
