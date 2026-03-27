import { Response } from 'express';
import { query, transaction } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import logger from '../utils/logger';
import { logAuditEvent } from '../services/auditLogger';
import { transformQuoteToFrontend } from '../utils/transformers';
import type {
    ApiPaginatedResponse,
    ApiSuccessResponse,
    CreateQuoteRequestDto,
    PartCadMetadata,
    PartSpecification,
    Quote,
    QuoteListQuery,
    UpdateQuoteRequestDto,
} from '../types/quote';

/**
 * Get all quotes for the organization
 * GET /api/quotes
 */
export const getQuotes = async (req: AuthRequest, res: Response) => {
    try {
        const { status, clientId, startDate, endDate, limit = 50, offset = 0 } = req.query as QuoteListQuery;

        const conditions: string[] = ['q.organization_id = $1'];
        const params: any[] = [req.user?.organizationId];
        let paramIndex = 2;

        if (status) {
            conditions.push(`q.status = $${paramIndex++}`);
            params.push(status);
        }

        if (clientId) {
            conditions.push(`q.client_id = $${paramIndex++}`);
            params.push(clientId);
        }

        if (startDate) {
            conditions.push(`q.created_at >= $${paramIndex++}`);
            params.push(startDate);
        }

        if (endDate) {
            conditions.push(`q.created_at <= $${paramIndex++}`);
            params.push(endDate);
        }

        const whereClause = conditions.join(' AND ');

        const quotesResult = await query(
            `SELECT q.* 
       FROM quotes q
       WHERE ${whereClause}
       ORDER BY q.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
            [...params, limit, offset]
        );

        // Fetch parts for each quote and transform to camelCase
        const quotesWithParts = await Promise.all(
            quotesResult.rows.map(async (quote) => {
                const partsResult = await query(
                    'SELECT * FROM parts WHERE quote_id = $1 ORDER BY created_at',
                    [quote.id]
                );

                return transformQuoteToFrontend(quote, partsResult.rows);
            })
        );

        const response: ApiPaginatedResponse<Quote[]> = {
            success: true,
            data: quotesWithParts,
            pagination: {
                limit: Number(limit),
                offset: Number(offset),
                total: quotesResult.rowCount,
            },
        };

        res.json(response);
    } catch (error: any) {
        logger.error('Get quotes error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quotes',
        });
    }
};

/**
 * Get single quote by ID
 * GET /api/quotes/:id
 */
export const getQuoteById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const quoteResult = await query(
            `SELECT q.* FROM quotes q WHERE q.id = $1 AND q.organization_id = $2`,
            [id, req.user?.organizationId]
        );

        if (quoteResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Quote not found',
            });
        }

        // Get parts for this quote
        const partsResult = await query(
            'SELECT * FROM parts WHERE quote_id = $1 ORDER BY created_at',
            [id]
        );

        const quote = transformQuoteToFrontend(quoteResult.rows[0], partsResult.rows);
        const response: ApiSuccessResponse<Quote> = {
            success: true,
            data: quote,
        };

        res.json(response);
    } catch (error: any) {
        logger.error('Get quote by ID error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quote',
        });
    }
};

/**
 * Create new quote
 * POST /api/quotes
 */
export const createQuote = async (req: AuthRequest, res: Response) => {
    try {
        const {
            quoteNumber,
            clientName,
            clientEmail,
            clientCompany,
            clientPhone,
            parts,
            subtotal,
            taxRate,
            taxAmount,
            shippingCost,
            totalAmount,
            validUntil,
            notes,
        } = req.body as CreateQuoteRequestDto;

        const toStoredCadMetadata = (part: PartSpecification): PartCadMetadata | null => {
            const hasCadData = Boolean(
                part.cadMetadata ||
                part.cadFileUrl ||
                part.cadFormat ||
                part.volume !== undefined ||
                part.surfaceArea !== undefined ||
                part.complexity !== undefined ||
                part.method
            );

            if (!hasCadData) {
                return null;
            }

            return {
                ...(part.cadMetadata ?? {}),
                fileUrl: part.cadMetadata?.fileUrl ?? part.cadFileUrl,
                format: part.cadMetadata?.format ?? part.cadFormat,
                volume: part.cadMetadata?.volume ?? part.volume,
                surfaceArea: part.cadMetadata?.surfaceArea ?? part.surfaceArea,
                complexity: part.cadMetadata?.complexity ?? part.complexity,
                metadata: {
                    ...(part.cadMetadata?.metadata ?? {}),
                    method: part.method,
                },
            };
        };

        const result = await transaction(async (client) => {
            // Create quote
            const quoteResult = await client.query(
                `INSERT INTO quotes (
          organization_id, quote_number, client_name, client_email, client_company, client_phone,
          subtotal, tax_rate, tax_amount, shipping_cost, total_amount, valid_until, notes, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
                [
                    req.user?.organizationId,
                    quoteNumber,
                    clientName,
                    clientEmail,
                    clientCompany || null,
                    clientPhone || null,
                    subtotal,
                    taxRate,
                    taxAmount,
                    shippingCost,
                    totalAmount,
                    validUntil || null,
                    notes || null,
                    req.user?.id,
                ]
            );

            const quote = quoteResult.rows[0];

            // Insert parts
            if (parts && parts.length > 0) {
                for (const part of parts) {
                    const cadMetadata = toStoredCadMetadata(part);
                    await client.query(
                        `INSERT INTO parts (
              quote_id, part_name, material, quantity, length, width, height, dimension_unit,
              finish, tolerance, notes, unit_price, total_price, cad_metadata
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
                        [
                            quote.id,
                            part.partName,
                            part.material,
                            part.quantity,
                            part.dimensions?.length || null,
                            part.dimensions?.width || null,
                            part.dimensions?.height || null,
                            part.dimensions?.unit || 'mm',
                            part.finish || null,
                            part.tolerance || null,
                            part.notes || null,
                            part.unitPrice,
                            part.totalPrice,
                            cadMetadata ? JSON.stringify(cadMetadata) : null,
                        ]
                    );
                }
            }

            return quote;
        });

        // Log audit event
        await logAuditEvent({
            userId: req.user?.id,
            organizationId: req.user?.organizationId,
            action: 'quote_created',
            resourceType: 'quote',
            resourceId: result.id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
        });

        logger.info('Quote created', { quoteId: result.id, quoteNumber });

        const partsResult = await query(
            'SELECT * FROM parts WHERE quote_id = $1 ORDER BY created_at',
            [result.id]
        );

        const response: ApiSuccessResponse<Quote> = {
            success: true,
            message: 'Quote created successfully',
            data: transformQuoteToFrontend(result, partsResult.rows),
        };

        res.status(201).json(response);
    } catch (error: any) {
        logger.error('Create quote error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create quote',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * Update quote
 * PUT /api/quotes/:id
 */
export const updateQuote = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { status, notes, validUntil } = req.body as UpdateQuoteRequestDto;

        // Verify quote belongs to organization
        const checkResult = await query(
            'SELECT id FROM quotes WHERE id = $1 AND organization_id = $2',
            [id, req.user?.organizationId]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Quote not found',
            });
        }

        const updates: string[] = [];
        const params: any[] = [];
        let paramIndex = 1;

        if (status) {
            updates.push(`status = $${paramIndex++}`);
            params.push(status);

            // Track status change timestamps
            if (status === 'sent') {
                updates.push(`sent_at = CURRENT_TIMESTAMP`);
            } else if (status === 'accepted') {
                updates.push(`accepted_at = CURRENT_TIMESTAMP`);
            } else if (status === 'rejected') {
                updates.push(`rejected_at = CURRENT_TIMESTAMP`);
            }
        }

        if (notes !== undefined) {
            updates.push(`notes = $${paramIndex++}`);
            params.push(notes);
        }

        if (validUntil !== undefined) {
            updates.push(`valid_until = $${paramIndex++}`);
            params.push(validUntil);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update',
            });
        }

        params.push(id);
        const result = await query(
            `UPDATE quotes SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
            params
        );

        const partsResult = await query(
            'SELECT * FROM parts WHERE quote_id = $1 ORDER BY created_at',
            [id]
        );

        // Log audit event
        await logAuditEvent({
            userId: req.user?.id,
            organizationId: req.user?.organizationId,
            action: 'quote_updated',
            resourceType: 'quote',
            resourceId: id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            details: { status, notes, validUntil },
        });

        const response: ApiSuccessResponse<Quote> = {
            success: true,
            message: 'Quote updated successfully',
            data: transformQuoteToFrontend(result.rows[0], partsResult.rows),
        };

        res.json(response);
    } catch (error: any) {
        logger.error('Update quote error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update quote',
        });
    }
};

/**
 * Delete quote
 * DELETE /api/quotes/:id
 */
export const deleteQuote = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        // Verify quote belongs to organization
        const checkResult = await query(
            'SELECT id FROM quotes WHERE id = $1 AND organization_id = $2',
            [id, req.user?.organizationId]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Quote not found',
            });
        }

        // Delete quote (cascade will delete parts)
        await query('DELETE FROM quotes WHERE id = $1', [id]);

        // Log audit event
        await logAuditEvent({
            userId: req.user?.id,
            organizationId: req.user?.organizationId,
            action: 'quote_deleted',
            resourceType: 'quote',
            resourceId: id,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
        });

        logger.info('Quote deleted', { quoteId: id });

        res.json({
            success: true,
            message: 'Quote deleted successfully',
        });
    } catch (error: any) {
        logger.error('Delete quote error', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete quote',
        });
    }
};
