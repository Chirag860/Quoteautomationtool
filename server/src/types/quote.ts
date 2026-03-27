export const QUOTE_STATUSES = [
    'draft',
    'pending_review',
    'approved',
    'sent',
    'accepted',
    'rejected',
    'expired',
    'void',
] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const PART_DIMENSION_UNITS = ['mm', 'cm', 'm', 'inch'] as const;

export type PartDimensionUnit = (typeof PART_DIMENSION_UNITS)[number];

export type CadConfidence = 'high' | 'medium' | 'low';

export interface ApiSuccessResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

export interface PaginationMeta {
    limit: number;
    offset: number;
    total: number | null;
}

export interface ApiPaginatedResponse<T> extends ApiSuccessResponse<T> {
    pagination: PaginationMeta;
}

export interface QuoteClientInfo {
    clientName: string;
    clientEmail: string;
    clientCompany: string;
    clientPhone: string;
}

export interface PartDimensions {
    length: number;
    width: number;
    height: number;
    unit: PartDimensionUnit;
}

export interface PartCadMetadata {
    fileName?: string;
    fileUrl?: string;
    format?: string;
    volume?: number;
    surfaceArea?: number;
    complexity?: number;
    vertexCount?: number;
    faceCount?: number;
    confidence?: CadConfidence;
    warnings?: string[];
    metadata?: Record<string, unknown>;
}

export interface PartSpecification {
    id: string;
    partName: string;
    material: string;
    quantity: number;
    dimensions: PartDimensions;
    finish: string;
    tolerance: string;
    method?: string;
    volume?: number;
    surfaceArea?: number;
    complexity?: number;
    cadMetadata?: PartCadMetadata | null;
    cadFileUrl?: string;
    cadFormat?: string;
    notes: string;
    unitPrice: number;
    totalPrice: number;
}

export interface QuoteSettings {
    taxRate: number;
    shippingCost: number;
    notes: string;
}

export interface Quote {
    id: string;
    quoteNumber: string;
    clientName: string;
    clientEmail: string;
    clientCompany: string;
    clientPhone: string;
    parts: PartSpecification[];
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    shippingCost: number;
    totalAmount: number;
    validUntil: string;
    createdAt: string;
    status: QuoteStatus;
    notes: string;
    pricingProfileId?: string | null;
    pricingProfileVersion?: number | null;
    calculationSnapshotId?: string | null;
}

export interface QuoteListQuery {
    status?: QuoteStatus;
    clientId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
}

export interface CreateQuoteRequestDto extends QuoteClientInfo, QuoteSettings {
    quoteNumber: string;
    parts: PartSpecification[];
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    validUntil: string;
}

export interface UpdateQuoteRequestDto {
    status?: QuoteStatus;
    notes?: string;
    validUntil?: string;
}
