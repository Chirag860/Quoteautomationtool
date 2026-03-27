import { NextFunction, Request, RequestHandler, Response } from 'express';
import { z, ZodTypeAny } from 'zod';

export const numericField = (fieldName: string, options?: { min?: number; max?: number }) =>
    z.preprocess((value) => {
        if (typeof value === 'string' && value.trim() !== '') {
            return Number(value);
        }
        return value;
    }, z.number({
        required_error: `${fieldName} is required`,
        invalid_type_error: `${fieldName} must be a number`,
    }).refine((value) => Number.isFinite(value), `${fieldName} must be finite`)
        .refine((value) => options?.min === undefined || value >= options.min, `${fieldName} must be at least ${options?.min}`)
        .refine((value) => options?.max === undefined || value <= options.max, `${fieldName} must be at most ${options?.max}`));

export const integerField = (fieldName: string, options?: { min?: number; max?: number }) =>
    z.preprocess((value) => {
        if (typeof value === 'string' && value.trim() !== '') {
            return Number(value);
        }
        return value;
    }, z.number({
        required_error: `${fieldName} is required`,
        invalid_type_error: `${fieldName} must be a number`,
    }).int(`${fieldName} must be an integer`)
        .refine((value) => options?.min === undefined || value >= options.min, `${fieldName} must be at least ${options?.min}`)
        .refine((value) => options?.max === undefined || value <= options.max, `${fieldName} must be at most ${options?.max}`));

export const pricingConfigurationSchema = z.object({
    baseRate: numericField('baseRate', { min: 0 }),
    hourlyRate: numericField('hourlyRate', { min: 0 }),
    laborRate: numericField('laborRate', { min: 0 }),
    minPrice: numericField('minPrice', { min: 0 }),
    markup: numericField('markup', { min: 0 }),
});

export const pricingMaterialSchema = z.object({
    materialKey: z.string().trim().min(1).max(100),
    displayName: z.string().trim().min(1).max(255),
    density: numericField('density', { min: 0 }),
    costPerCm3: numericField('costPerCm3', { min: 0 }),
    machinability: numericField('machinability', { min: 0 }),
});

export const pricingFinishSchema = z.object({
    finishKey: z.string().trim().min(1).max(100),
    displayName: z.string().trim().min(1).max(255),
    base: numericField('base', { min: 0 }),
    perCm2: numericField('perCm2', { min: 0 }),
});

export const pricingToleranceSchema = z.object({
    toleranceKey: z.string().trim().min(1).max(100),
    displayName: z.string().trim().min(1).max(255),
    multiplier: numericField('multiplier', { min: 0 }),
});

export const pricingMethodSchema = z.object({
    methodKey: z.string().trim().min(1).max(100),
    displayName: z.string().trim().min(1).max(255),
    multiplier: numericField('multiplier', { min: 0 }),
    setupMultiplier: numericField('setupMultiplier', { min: 0 }),
});

export const pricingDiscountTierSchema = z.object({
    minQuantity: integerField('minQuantity', { min: 1 }),
    discountRate: numericField('discountRate', { min: 0, max: 1 }),
});

export const pricingProfileStatusSchema = z.enum(['draft', 'published', 'archived']);
export const pricingRoundingModeSchema = z.enum(['half_up', 'half_even', 'ceiling', 'floor']);

export const createPricingProfileSchema = z.object({
    name: z.string().trim().min(1).max(255),
    currency: z.string().trim().length(3).transform((value) => value.toUpperCase()),
    roundingMode: pricingRoundingModeSchema,
    roundingPrecision: integerField('roundingPrecision', { min: 0, max: 6 }),
    configuration: pricingConfigurationSchema,
    materials: z.array(pricingMaterialSchema).min(1),
    finishes: z.array(pricingFinishSchema).min(1),
    tolerances: z.array(pricingToleranceSchema).min(1),
    methods: z.array(pricingMethodSchema).min(1),
    discountTiers: z.array(pricingDiscountTierSchema).default([]),
});

export const updatePricingProfileSchema = createPricingProfileSchema.partial().extend({
    status: pricingProfileStatusSchema.optional(),
});

const buildValidationErrors = (error: z.ZodError) =>
    error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
    }));

export const validateSchema = <T extends ZodTypeAny>(
    schema: T,
    source: 'body' | 'query' | 'params' = 'body'
): RequestHandler => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                errors: buildValidationErrors(result.error),
            });
        }

        (req as Request & Record<typeof source, unknown>)[source] = result.data;
        next();
    };
};

export type CreatePricingProfileInput = z.infer<typeof createPricingProfileSchema>;
export type UpdatePricingProfileInput = z.infer<typeof updatePricingProfileSchema>;
