/**
 * Pricing Utilities
 * Centralizes all pricing logic for the application
 */

export interface PricingConfiguration {
    baseRate: number; // Base setup fee
    hourlyRate: number; // Machine hourly rate
    laborRate: number; // Labor hourly rate
    minPrice: number; // Minimum price per part
    markup: number; // Profit margin (e.g., 0.4 for 40%)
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

export const DEFAULT_PRICING_CONFIG: PricingConfiguration = {
    baseRate: 50,
    hourlyRate: 60,
    laborRate: 40,
    minPrice: 15,
    markup: 0.3,
};

// Material density (g/cm3) and cost ($/cm3)
export const MATERIAL_PROPERTIES: Record<string, { density: number; costPerCm3: number; machinability: number }> = {
    'aluminum': { density: 2.7, costPerCm3: 0.15, machinability: 1.0 },
    'steel': { density: 7.85, costPerCm3: 0.12, machinability: 1.8 },
    'stainless-steel': { density: 8.0, costPerCm3: 0.25, machinability: 2.5 },
    'brass': { density: 8.73, costPerCm3: 0.20, machinability: 0.8 },
    'copper': { density: 8.96, costPerCm3: 0.22, machinability: 1.2 },
    'titanium': { density: 4.5, costPerCm3: 0.45, machinability: 3.0 },
    'plastic-abs': { density: 1.04, costPerCm3: 0.08, machinability: 0.5 },
    'plastic-pla': { density: 1.24, costPerCm3: 0.06, machinability: 0.5 },
    'plastic-nylon': { density: 1.15, costPerCm3: 0.10, machinability: 0.6 },
};

export const FINISH_PRICING: Record<string, { base: number; perCm2: number }> = {
    'none': { base: 0, perCm2: 0 },
    'anodized': { base: 10, perCm2: 0.05 },
    'powder-coated': { base: 15, perCm2: 0.08 },
    'polished': { base: 20, perCm2: 0.10 },
    'brushed': { base: 15, perCm2: 0.06 },
    'painted': { base: 12, perCm2: 0.07 },
};

export const TOLERANCE_MULTIPLIERS: Record<string, number> = {
    'standard': 1.0, // ±0.1mm
    'medium': 1.2,   // ±0.05mm
    'tight': 1.5,    // ±0.02mm
    'precision': 2.5 // ±0.01mm
};

export const MANUFACTURING_METHODS: Record<string, { name: string; multiplier: number; setupMultiplier: number }> = {
    'cnc-milling': { name: 'CNC Milling', multiplier: 1.5, setupMultiplier: 1.0 },
    'cnc-turning': { name: 'CNC Turning', multiplier: 1.3, setupMultiplier: 1.0 },
    '3d-printing-fdm': { name: '3D Printing (FDM)', multiplier: 0.8, setupMultiplier: 0.2 },
    '3d-printing-sla': { name: '3D Printing (SLA)', multiplier: 1.2, setupMultiplier: 0.3 },
    'sheet-metal': { name: 'Sheet Metal', multiplier: 0.9, setupMultiplier: 0.8 },
};

export const calculateQuantityDiscount = (quantity: number): number => {
    if (quantity >= 1000) return 0.40; // 40% off
    if (quantity >= 500) return 0.30; // 30% off
    if (quantity >= 100) return 0.20; // 20% off
    if (quantity >= 50) return 0.15; // 15% off
    if (quantity >= 20) return 0.10; // 10% off
    if (quantity >= 10) return 0.05; // 5% off
    return 0;
};

export const calculatePartPrice = (
    part: {
        material: string;
        quantity: number;
        volume: number; // cm3
        surfaceArea?: number; // cm2
        dimensions: { length: number; width: number; height: number; unit: string };
        finish: string;
        tolerance: string;
        method?: string;
        complexity?: number; // 1-10
    },
    config: PricingConfiguration = DEFAULT_PRICING_CONFIG
): PriceBreakdown => {
    const { material, quantity, volume, surfaceArea, finish, tolerance, method = 'cnc-milling', complexity = 1 } = part;

    // 1. Material Cost
    const materialProp = MATERIAL_PROPERTIES[material] || MATERIAL_PROPERTIES['aluminum'];
    const materialCost = volume * materialProp.costPerCm3;

    // 2. Machining/Processing Cost
    // Estimate time based on volume removal rate and complexity
    // Base removal rate: 50 cm3/min for aluminum (adjusted by machinability)
    const removalRate = 50 / materialProp.machinability;
    const machiningTimeMinutes = (volume / removalRate) * complexity * 2; // Factor of 2 for roughing + finishing
    const machiningCost = (machiningTimeMinutes / 60) * config.hourlyRate * MANUFACTURING_METHODS[method].multiplier;

    // 3. Finish Cost
    // Estimate surface area if not provided (box approximation)
    const area = surfaceArea || (2 * (part.dimensions.length * part.dimensions.width + part.dimensions.length * part.dimensions.height + part.dimensions.width * part.dimensions.height)) / 100; // Convert mm2 to cm2 if unit is mm
    const finishProp = FINISH_PRICING[finish] || FINISH_PRICING['none'];
    const finishCost = finishProp.base + (area * finishProp.perCm2);

    // 4. Labor Cost (Handling, inspection, packing)
    const laborTimeMinutes = 5 + (complexity * 2); // Base 5 mins + complexity
    const laborCost = (laborTimeMinutes / 60) * config.laborRate;

    // 5. Setup Cost (Amortized)
    const setupCostTotal = config.baseRate * MANUFACTURING_METHODS[method].setupMultiplier;
    const setupCostPerPart = setupCostTotal / quantity;

    // 6. Subtotal & Multipliers
    const toleranceMult = TOLERANCE_MULTIPLIERS[tolerance] || 1.0;

    const subtotal = (materialCost + machiningCost + laborCost + finishCost + setupCostPerPart) * toleranceMult;

    // 7. Markup
    const markupAmount = subtotal * config.markup;

    // 8. Total per part (before discount)
    let totalPerPart = Math.max(subtotal + markupAmount, config.minPrice);

    // 9. Quantity Discount
    const discountRate = calculateQuantityDiscount(quantity);
    const discountAmount = totalPerPart * discountRate;
    const finalPerPart = totalPerPart - discountAmount;

    return {
        materialCost: Number(materialCost.toFixed(2)),
        machiningCost: Number(machiningCost.toFixed(2)),
        laborCost: Number(laborCost.toFixed(2)),
        finishCost: Number(finishCost.toFixed(2)),
        setupCost: Number(setupCostPerPart.toFixed(2)),
        subtotal: Number(subtotal.toFixed(2)),
        markupAmount: Number(markupAmount.toFixed(2)),
        totalPerPart: Number(totalPerPart.toFixed(2)),
        totalPrice: Number((totalPerPart * quantity).toFixed(2)),
        quantityDiscount: Number((discountAmount * quantity).toFixed(2)),
        finalTotal: Number((finalPerPart * quantity).toFixed(2))
    };
};
