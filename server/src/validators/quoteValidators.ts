import { z } from 'zod';
import { QUOTE_STATUSES, PART_DIMENSION_UNITS } from '../types/quote';
import { integerField, numericField, validateSchema } from './pricingValidators';

const cadConfidenceSchema = z.enum(['high', 'medium', 'low']);

export const partDimensionsSchema = z.object({
    length: numericField('length', { min: 0 }),
    width: numericField('width', { min: 0 }),
    height: numericField('height', { min: 0 }),
    unit: z.enum(PART_DIMENSION_UNITS),
});

export const partCadMetadataSchema = z.object({
    fileName: z.string().trim().min(1).max(255).optional(),
    fileUrl: z.string().trim().url().optional(),
    format: z.string().trim().min(1).max(100).optional(),
    volume: numericField('volume', { min: 0 }).optional(),
    surfaceArea: numericField('surfaceArea', { min: 0 }).optional(),
    complexity: numericField('complexity', { min: 0 }).optional(),
    vertexCount: integerField('vertexCount', { min: 0 }).optional(),
    faceCount: integerField('faceCount', { min: 0 }).optional(),
    confidence: cadConfidenceSchema.optional(),
    warnings: z.array(z.string().trim().min(1)).optional(),
    metadata: z.record(z.unknown()).optional(),
}).nullable().optional();

export const partSpecificationSchema = z.object({
    id: z.string().trim().uuid(),
    partName: z.string().trim().min(1).max(255),
    material: z.string().trim().min(1).max(100),
    quantity: integerField('quantity', { min: 1 }),
    dimensions: partDimensionsSchema,
    finish: z.string().trim().min(1).max(100),
    tolerance: z.string().trim().min(1).max(100),
    method: z.string().trim().min(1).max(100).optional(),
    volume: numericField('volume', { min: 0 }).optional(),
    surfaceArea: numericField('surfaceArea', { min: 0 }).optional(),
    complexity: numericField('complexity', { min: 0 }).optional(),
    cadMetadata: partCadMetadataSchema,
    cadFileUrl: z.string().trim().url().optional(),
    cadFormat: z.string().trim().min(1).max(100).optional(),
    notes: z.string().trim().max(5000).default(''),
    unitPrice: numericField('unitPrice', { min: 0 }),
    totalPrice: numericField('totalPrice', { min: 0 }),
});

export const quoteStatusSchema = z.enum(QUOTE_STATUSES);

export const createQuoteSchema = z.object({
    quoteNumber: z.string().trim().min(1).max(50),
    clientName: z.string().trim().min(1).max(255),
    clientEmail: z.string().trim().email().max(255),
    clientCompany: z.string().trim().max(255).default(''),
    clientPhone: z.string().trim().max(50).default(''),
    parts: z.array(partSpecificationSchema).min(1),
    subtotal: numericField('subtotal', { min: 0 }),
    taxRate: numericField('taxRate', { min: 0 }),
    taxAmount: numericField('taxAmount', { min: 0 }),
    shippingCost: numericField('shippingCost', { min: 0 }),
    totalAmount: numericField('totalAmount', { min: 0 }),
    validUntil: z.string().datetime(),
    notes: z.string().trim().max(5000).default(''),
});

export const updateQuoteSchema = z.object({
    status: quoteStatusSchema.optional(),
    notes: z.string().trim().max(5000).optional(),
    validUntil: z.string().datetime().optional(),
}).refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
});

export const quoteListQuerySchema = z.object({
    status: quoteStatusSchema.optional(),
    clientId: z.string().trim().uuid().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    limit: integerField('limit', { min: 1, max: 500 }).optional(),
    offset: integerField('offset', { min: 0 }).optional(),
});

export const validateCreateQuote = validateSchema(createQuoteSchema, 'body');
export const validateUpdateQuote = validateSchema(updateQuoteSchema, 'body');
export const validateQuoteListQuery = validateSchema(quoteListQuerySchema, 'query');

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
export type UpdateQuoteInput = z.infer<typeof updateQuoteSchema>;
export type QuoteListQueryInput = z.infer<typeof quoteListQuerySchema>;
