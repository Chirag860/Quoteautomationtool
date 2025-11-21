/**
 * Transform database quote to frontend format
 * Converts snake_case to camelCase
 */
export const transformQuoteToFrontend = (dbQuote: any, parts: any[] = []) => {
    return {
        id: dbQuote.id,
        quoteNumber: dbQuote.quote_number,
        clientName: dbQuote.client_name,
        clientEmail: dbQuote.client_email,
        clientCompany: dbQuote.client_company,
        clientPhone: dbQuote.client_phone,
        subtotal: parseFloat(dbQuote.subtotal),
        taxRate: parseFloat(dbQuote.tax_rate),
        taxAmount: parseFloat(dbQuote.tax_amount),
        shippingCost: parseFloat(dbQuote.shipping_cost),
        totalAmount: parseFloat(dbQuote.total_amount),
        validUntil: dbQuote.valid_until,
        createdAt: dbQuote.created_at,
        status: dbQuote.status,
        notes: dbQuote.notes,
        parts: parts.map(transformPartToFrontend),
    };
};

/**
 * Transform database part to frontend format
 */
export const transformPartToFrontend = (dbPart: any) => {
    return {
        id: dbPart.id,
        partName: dbPart.part_name,
        material: dbPart.material,
        quantity: dbPart.quantity,
        dimensions: {
            length: dbPart.length,
            width: dbPart.width,
            height: dbPart.height,
            unit: dbPart.dimension_unit,
        },
        finish: dbPart.finish,
        tolerance: dbPart.tolerance,
        notes: dbPart.notes,
        unitPrice: parseFloat(dbPart.unit_price),
        totalPrice: parseFloat(dbPart.total_price),
    };
};
