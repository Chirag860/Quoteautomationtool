import type { PartCadMetadata, PartSpecification, Quote } from '../types/quote';

const parseNumeric = (value: unknown): number => {
    if (typeof value === 'number') {
        return value;
    }

    if (typeof value === 'string') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    return 0;
};

const parseCadMetadata = (value: unknown): PartCadMetadata | null => {
    if (!value) {
        return null;
    }

    if (typeof value === 'string') {
        try {
            return JSON.parse(value) as PartCadMetadata;
        } catch {
            return null;
        }
    }

    if (typeof value === 'object') {
        return value as PartCadMetadata;
    }

    return null;
};

/**
 * Transform database quote to frontend format
 * Converts snake_case to camelCase
 */
export const transformQuoteToFrontend = (dbQuote: any, parts: any[] = []): Quote => {
    return {
        id: dbQuote.id,
        quoteNumber: dbQuote.quote_number,
        clientName: dbQuote.client_name,
        clientEmail: dbQuote.client_email,
        clientCompany: dbQuote.client_company,
        clientPhone: dbQuote.client_phone,
        subtotal: parseNumeric(dbQuote.subtotal),
        taxRate: parseNumeric(dbQuote.tax_rate),
        taxAmount: parseNumeric(dbQuote.tax_amount),
        shippingCost: parseNumeric(dbQuote.shipping_cost),
        totalAmount: parseNumeric(dbQuote.total_amount),
        validUntil: dbQuote.valid_until ? new Date(dbQuote.valid_until).toISOString() : '',
        createdAt: dbQuote.created_at,
        status: dbQuote.status,
        notes: dbQuote.notes,
        pricingProfileId: dbQuote.pricing_profile_id ?? null,
        pricingProfileVersion: dbQuote.pricing_profile_version ?? null,
        calculationSnapshotId: dbQuote.calculation_snapshot_id ?? null,
        parts: parts.map(transformPartToFrontend),
    };
};

/**
 * Transform database part to frontend format
 */
export const transformPartToFrontend = (dbPart: any): PartSpecification => {
    const cadMetadata = parseCadMetadata(dbPart.cad_metadata);

    return {
        id: dbPart.id,
        partName: dbPart.part_name,
        material: dbPart.material,
        quantity: dbPart.quantity,
        dimensions: {
            length: parseNumeric(dbPart.length),
            width: parseNumeric(dbPart.width),
            height: parseNumeric(dbPart.height),
            unit: dbPart.dimension_unit,
        },
        finish: dbPart.finish,
        tolerance: dbPart.tolerance,
        method: typeof cadMetadata?.metadata?.method === 'string' ? cadMetadata.metadata.method : undefined,
        volume: cadMetadata?.volume,
        surfaceArea: cadMetadata?.surfaceArea,
        complexity: cadMetadata?.complexity,
        cadMetadata,
        cadFileUrl: cadMetadata?.fileUrl,
        cadFormat: cadMetadata?.format,
        notes: dbPart.notes,
        unitPrice: parseNumeric(dbPart.unit_price),
        totalPrice: parseNumeric(dbPart.total_price),
    };
};
