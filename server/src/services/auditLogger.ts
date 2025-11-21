import { query } from '../config/database';
import logger from '../utils/logger';

interface AuditLogData {
    userId?: string;
    organizationId?: string;
    action: string;
    resourceType?: string;
    resourceId?: string;
    ipAddress?: string;
    userAgent?: string;
    details?: any;
}

/**
 * Log an audit event to the database
 */
export const logAuditEvent = async (data: AuditLogData): Promise<void> => {
    try {
        await query(
            `INSERT INTO audit_logs 
       (user_id, organization_id, action, resource_type, resource_id, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                data.userId || null,
                data.organizationId || null,
                data.action,
                data.resourceType || null,
                data.resourceId || null,
                data.ipAddress || null,
                data.userAgent || null,
                data.details ? JSON.stringify(data.details) : null,
            ]
        );

        logger.debug('Audit event logged', { action: data.action, userId: data.userId });
    } catch (error) {
        logger.error('Failed to log audit event', error);
        // Don't throw error - audit logging should not break the main flow
    }
};

/**
 * Get audit logs with filtering
 */
export const getAuditLogs = async (filters: {
    userId?: string;
    organizationId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
}) => {
    try {
        const conditions: string[] = [];
        const params: any[] = [];
        let paramIndex = 1;

        if (filters.userId) {
            conditions.push(`user_id = $${paramIndex++}`);
            params.push(filters.userId);
        }

        if (filters.organizationId) {
            conditions.push(`organization_id = $${paramIndex++}`);
            params.push(filters.organizationId);
        }

        if (filters.action) {
            conditions.push(`action = $${paramIndex++}`);
            params.push(filters.action);
        }

        if (filters.startDate) {
            conditions.push(`created_at >= $${paramIndex++}`);
            params.push(filters.startDate);
        }

        if (filters.endDate) {
            conditions.push(`created_at <= $${paramIndex++}`);
            params.push(filters.endDate);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const limit = filters.limit || 100;
        const offset = filters.offset || 0;

        const result = await query(
            `SELECT al.*, u.email as user_email, u.first_name, u.last_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
            [...params, limit, offset]
        );

        return result.rows;
    } catch (error) {
        logger.error('Failed to get audit logs', error);
        throw error;
    }
};
