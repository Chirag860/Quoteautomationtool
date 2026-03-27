import type { PartDimensions } from './quote';

export type PricingRoundingMode = 'half_up' | 'half_even' | 'ceiling' | 'floor';

export interface PricingConfiguration {
    baseRate: number;
    hourlyRate: number;
    laborRate: number;
    minPrice: number;
    markup: number;
}

export interface MaterialProperty {
    density: number;
    costPerCm3: number;
    machinability: number;
}

export interface FinishPricing {
    base: number;
    perCm2: number;
}

export interface ManufacturingMethod {
    name: string;
    multiplier: number;
    setupMultiplier: number;
}

export interface PriceBreakdown {
    materialCost: number;
    machiningCost: number;
    laborCost: number;
    finishCost: number;
    setupCost: number;
    subtotal: number;
    markupAmount: number;
    totalPerPart: number;
    totalPrice: number;
    quantityDiscount: number;
    finalTotal: number;
}

export interface PricingProfileDto {
    id: string;
    organizationId: string;
    name: string;
    version: number;
    status: 'draft' | 'published' | 'archived';
    currency: string;
    roundingMode: PricingRoundingMode;
    roundingPrecision: number;
    baseRate: number;
    hourlyRate: number;
    laborRate: number;
    minPrice: number;
    markup: number;
}

export interface PricingMaterialDto {
    materialKey: string;
    displayName: string;
    density: number;
    costPerCm3: number;
    machinability: number;
}

export interface PricingFinishDto {
    finishKey: string;
    displayName: string;
    base: number;
    perCm2: number;
}

export interface PricingToleranceDto {
    toleranceKey: string;
    displayName: string;
    multiplier: number;
}

export interface PricingMethodDto {
    methodKey: string;
    displayName: string;
    multiplier: number;
    setupMultiplier: number;
}

export interface PricingDiscountTierDto {
    minQuantity: number;
    discountRate: number;
}

export interface PricingRuleReference {
    category: 'material' | 'finish' | 'method' | 'tolerance' | 'discount' | 'tax' | 'shipping' | 'rounding';
    key: string;
    version?: number;
    description?: string;
}

export interface PricingWarning {
    code: string;
    message: string;
    severity: 'info' | 'warning' | 'error';
}

export interface RoundingTrailEntry {
    label: string;
    input: number;
    output: number;
    precision: number;
    mode: PricingRoundingMode;
}

export interface QuoteCalculationLineInput {
    partId: string;
    material: string;
    quantity: number;
    dimensions: PartDimensions;
    finish: string;
    tolerance: string;
    method?: string;
    volume?: number;
    surfaceArea?: number;
    complexity?: number;
}

export interface QuoteCalculationLineBreakdown {
    partId: string;
    unitPrice: number;
    totalPrice: number;
    materialCost: number;
    machiningCost: number;
    laborCost: number;
    finishCost: number;
    setupCost: number;
    subtotal: number;
    markupAmount: number;
    quantityDiscount: number;
    rulesUsed: PricingRuleReference[];
    warnings: PricingWarning[];
}

export interface QuoteCalculationInput {
    currency?: string;
    taxRate: number;
    shippingCost: number;
    parts: QuoteCalculationLineInput[];
}

export interface QuoteCalculationOutput {
    currency: string;
    normalizedInputs: QuoteCalculationInput;
    lineItems: QuoteCalculationLineBreakdown[];
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    shippingCost: number;
    totalAmount: number;
    warnings: PricingWarning[];
    rulesUsed: PricingRuleReference[];
    roundingTrail: RoundingTrailEntry[];
}
