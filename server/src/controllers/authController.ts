import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { query, transaction } from '../config/database';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, AuthRequest } from '../middleware/authMiddleware';
import { body, validationResult } from 'express-validator';
import logger from '../utils/logger';
import { logAuditEvent } from '../services/auditLogger';

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '10');

/**
 * Register a new user
 * POST /api/auth/register
 */
export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, firstName, lastName, organizationName } = req.body;

        // Check if user already exists
        const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Email already registered',
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

        // Create organization and user in a transaction
        const result = await transaction(async (client) => {
            // Create organization
            const orgResult = await client.query(
                `INSERT INTO organizations (name) VALUES ($1) RETURNING id`,
                [organizationName || `${firstName}'s Organization`]
            );
            const organizationId = orgResult.rows[0].id;

            // Create user (first user is admin)
            const userResult = await client.query(
                `INSERT INTO users (email, password_hash, first_name, last_name, organization_id, role)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, email, first_name, last_name, role, organization_id`,
                [email, passwordHash, firstName, lastName, organizationId, 'admin']
            );

            return userResult.rows[0];
        });

        // Generate tokens
        const accessToken = generateAccessToken(
            result.id,
            result.email,
            result.role,
            result.organization_id
        );
        const refreshToken = generateRefreshToken(result.id);

        // Log audit event
        await logAuditEvent({
            userId: result.id,
            organizationId: result.organization_id,
            action: 'user_registered',
            resourceType: 'user',
            resourceId: result.id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
        });

        logger.info('User registered successfully', { userId: result.id, email: result.email });

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: {
                    id: result.id,
                    email: result.email,
                    firstName: result.first_name,
                    lastName: result.last_name,
                    role: result.role,
                },
                accessToken,
                refreshToken,
            },
        });
    } catch (error: any) {
        logger.error('Registration error', error);
        console.error('Full registration error:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message || 'Unknown error',
            details: error
        });
    }
};

/**
 * Login user
 * POST /api/auth/login
 */
export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        // Find user
        const result = await query(
            `SELECT id, email, password_hash, first_name, last_name, role, organization_id, is_active
       FROM users WHERE email = $1`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        const user = result.rows[0];

        // Check if account is active
        if (!user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated',
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            await logAuditEvent({
                userId: user.id,
                organizationId: user.organization_id,
                action: 'login_failed',
                resourceType: 'user',
                resourceId: user.id,
                ipAddress: req.ip,
                userAgent: req.get('user-agent'),
                details: { reason: 'invalid_password' },
            });

            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        // Update last login
        await query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

        // Generate tokens
        const accessToken = generateAccessToken(
            user.id,
            user.email,
            user.role,
            user.organization_id
        );
        const refreshToken = generateRefreshToken(user.id);

        // Log successful login
        await logAuditEvent({
            userId: user.id,
            organizationId: user.organization_id,
            action: 'login_success',
            resourceType: 'user',
            resourceId: user.id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
        });

        logger.info('User logged in successfully', { userId: user.id, email: user.email });

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    role: user.role,
                },
                accessToken,
                refreshToken,
            },
        });
    } catch (error: any) {
        logger.error('Login error', error);
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export const refreshToken = async (req: Request, res: Response) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: 'Refresh token required',
            });
        }

        // Verify refresh token
        const decoded = verifyRefreshToken(refreshToken);

        // Get user info
        const result = await query(
            'SELECT id, email, role, organization_id, is_active FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (result.rows.length === 0 || !result.rows[0].is_active) {
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token',
            });
        }

        const user = result.rows[0];

        // Generate new access token
        const newAccessToken = generateAccessToken(
            user.id,
            user.email,
            user.role,
            user.organization_id
        );

        res.json({
            success: true,
            data: {
                accessToken: newAccessToken,
            },
        });
    } catch (error: any) {
        logger.error('Token refresh error', error);
        res.status(401).json({
            success: false,
            message: 'Invalid refresh token',
        });
    }
};

/**
 * Get current user profile
 * GET /api/auth/me
 */
export const getCurrentUser = async (req: AuthRequest, res: Response) => {
    try {
        const result = await query(
            `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.created_at,
              o.id as org_id, o.name as org_name
       FROM users u
       LEFT JOIN organizations o ON u.organization_id = o.id
       WHERE u.id = $1`,
            [req.user?.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        const user = result.rows[0];

        res.json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role,
                organization: {
                    id: user.org_id,
                    name: user.org_name,
                },
                createdAt: user.created_at,
            },
        });
    } catch (error: any) {
        logger.error('Get current user error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get user profile',
        });
    }
};

/**
 * Logout user (client-side token removal)
 * POST /api/auth/logout
 */
export const logout = async (req: AuthRequest, res: Response) => {
    try {
        // Log logout event
        if (req.user) {
            await logAuditEvent({
                userId: req.user.id,
                organizationId: req.user.organizationId,
                action: 'logout',
                resourceType: 'user',
                resourceId: req.user.id,
                ipAddress: req.ip,
                userAgent: req.get('user-agent'),
            });
        }

        res.json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error: any) {
        logger.error('Logout error', error);
        res.status(500).json({
            success: false,
            message: 'Logout failed',
        });
    }
};

// Validation rules
export const registerValidation = [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain uppercase, lowercase, and number'),
    body('firstName').trim().notEmpty().withMessage('First name required'),
    body('lastName').trim().notEmpty().withMessage('Last name required'),
];

export const loginValidation = [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
];
