// Standalone Pricing Logic for Testing

// --- Copied from pricingUtils.ts ---
export const MATERIAL_PRICING: Record<string, { baseCost: number; density: number }> = {
    aluminum: { baseCost: 0.15, density: 2.7 },
    steel: { baseCost: 0.10, density: 7.85 },
    'stainless-steel': { baseCost: 0.25, density: 8.0 },
    brass: { baseCost: 0.30, density: 8.73 },
    copper: { baseCost: 0.40, density: 8.96 },
    titanium: { baseCost: 0.80, density: 4.5 },
    'plastic-abs': { baseCost: 0.05, density: 1.04 },
    'plastic-pla': { baseCost: 0.04, density: 1.24 },
    'plastic-nylon': { baseCost: 0.08, density: 1.15 },
};

export const FINISH_PRICING: Record<string, { base: number; perCm2: number }> = {
    none: { base: 0, perCm2: 0 },
    anodized: { base: 20, perCm2: 0.05 },
    'powder-coated': { base: 30, perCm2: 0.08 },
    polished: { base: 15, perCm2: 0.10 },
    brushed: { base: 10, perCm2: 0.05 },
    painted: { base: 25, perCm2: 0.06 },
};

export const TOLERANCE_MULTIPLIERS: Record<string, number> = {
    standard: 1.0, // ±0.1mm
    medium: 1.2,   // ±0.05mm
    tight: 1.5,    // ±0.02mm
    precision: 2.0, // ±0.01mm
};

export const MANUFACTURING_METHODS: Record<string, { name: string; multiplier: number; setupCost: number }> = {
    'cnc-milling': { name: 'CNC Milling', multiplier: 1.0, setupCost: 50 },
    'cnc-turning': { name: 'CNC Turning', multiplier: 0.9, setupCost: 40 },
    '3d-printing-fdm': { name: '3D Printing (FDM)', multiplier: 0.4, setupCost: 10 },
    '3d-printing-sla': { name: '3D Printing (SLA)', multiplier: 0.6, setupCost: 15 },
    'sheet-metal': { name: 'Sheet Metal', multiplier: 0.8, setupCost: 30 },
};

export const QUANTITY_DISCOUNTS = [
    { min: 100, discount: 0.20 },
    { min: 50, discount: 0.15 },
    { min: 20, discount: 0.10 },
    { min: 10, discount: 0.05 },
    { min: 0, discount: 0 },
];

export interface PriceBreakdown {
    materialCost: number;
    machiningCost: number;
    finishCost: number;
    setupCost: number;
    laborCost: number;
    subtotal: number;
    markup: number;
    unitPrice: number;
    totalPrice: number;
    totalPerPart: number;
}

export interface PricingParams {
    material: string;
    quantity: number;
    volume: number; // cm3
    surfaceArea?: number; // cm2
    dimensions: { length: number; width: number; height: number; unit: string };
    finish: string;
    tolerance: string;
    method: string;
    complexity: number; // 1-10
}

export function calculatePartPrice(params: PricingParams): PriceBreakdown {
    const { material, quantity, volume, surfaceArea, dimensions, finish, tolerance, method, complexity } = params;

    // 1. Material Cost
    const materialInfo = MATERIAL_PRICING[material] || MATERIAL_PRICING['aluminum'];
    // Add 20% waste factor
    const materialCost = volume * materialInfo.density * materialInfo.baseCost * 1.2;

    // 2. Machining/Processing Cost
    const methodInfo = MANUFACTURING_METHODS[method] || MANUFACTURING_METHODS['cnc-milling'];

    // Base machining rate per hour
    const hourlyRate = 60;

    // Estimate time based on volume and complexity
    // Simple heuristic: 1 min per 10cm3 + complexity factor
    const baseTimeMinutes = (volume / 10) + (complexity * 5);
    const machiningTimeHours = baseTimeMinutes / 60;

    const machiningCost = machiningTimeHours * hourlyRate * methodInfo.multiplier * TOLERANCE_MULTIPLIERS[tolerance || 'standard'];

    // 3. Finish Cost
    const finishInfo = FINISH_PRICING[finish] || FINISH_PRICING['none'];
    // Estimate surface area if not provided (box approximation)
    const estimatedSurfaceArea = surfaceArea || (2 * (dimensions.length * dimensions.width + dimensions.length * dimensions.height + dimensions.width * dimensions.height) / (dimensions.unit === 'mm' ? 100 : 1));

    const finishCost = finishInfo.base + (estimatedSurfaceArea * finishInfo.perCm2);

    // 4. Setup Cost (Amortized)
    const totalSetupCost = methodInfo.setupCost;
    const setupCostPerPart = totalSetupCost / quantity;

    // 5. Labor Cost (Handling, inspection)
    const laborCostPerPart = 5 + (complexity * 0.5);

    // Subtotal
    const subtotal = materialCost + machiningCost + finishCost + setupCostPerPart + laborCostPerPart;

    // 6. Markup & Margin
    const markupPercentage = 0.30; // 30% margin
    const markup = subtotal * markupPercentage;

    let unitPrice = subtotal + markup;

    // 7. Quantity Discount
    const discountTier = QUANTITY_DISCOUNTS.find(d => quantity >= d.min) || { discount: 0 };
    unitPrice = unitPrice * (1 - discountTier.discount);

    // Minimum Price Guard
    const minPrice = 10;
    unitPrice = Math.max(unitPrice, minPrice);

    const totalPrice = unitPrice * quantity;

    return {
        materialCost,
        machiningCost,
        finishCost,
        setupCost: setupCostPerPart,
        laborCost: laborCostPerPart,
        subtotal,
        markup,
        unitPrice,
        totalPrice,
        totalPerPart: unitPrice
    };
}

// --- Test Execution ---

console.log('🚀 Starting Standalone Pricing Logic Tests...\n');

const testCases = [
    {
        name: 'Standard Aluminum Part (1 qty)',
        input: {
            material: 'aluminum',
            quantity: 1,
            volume: 100, // cm3
            surfaceArea: 200, // cm2
            dimensions: { length: 100, width: 10, height: 10, unit: 'mm' },
            finish: 'none',
            tolerance: 'standard',
            method: 'cnc-milling',
            complexity: 1,
        },
    },
    {
        name: 'Bulk Discount (100 qty)',
        input: {
            material: 'aluminum',
            quantity: 100,
            volume: 100,
            surfaceArea: 200,
            dimensions: { length: 100, width: 10, height: 10, unit: 'mm' },
            finish: 'none',
            tolerance: 'standard',
            method: 'cnc-milling',
            complexity: 1,
        },
    },
    {
        name: '3D Printing Method',
        input: {
            material: 'plastic-abs',
            quantity: 1,
            volume: 50,
            surfaceArea: 150,
            dimensions: { length: 50, width: 20, height: 50, unit: 'mm' },
            finish: 'none',
            tolerance: 'standard',
            method: '3d-printing-fdm',
            complexity: 1,
        },
    },
    {
        name: 'High Complexity Part',
        input: {
            material: 'aluminum',
            quantity: 1,
            volume: 100,
            surfaceArea: 500, // High surface area
            dimensions: { length: 100, width: 10, height: 10, unit: 'mm' },
            finish: 'anodized',
            tolerance: 'tight',
            method: 'cnc-milling',
            complexity: 8,
        },
    },
];

testCases.forEach((test) => {
    console.log(`Testing: ${test.name}`);
    const result = calculatePartPrice(test.input);
    console.log(`  Input: ${test.input.material}, Qty: ${test.input.quantity}, Method: ${test.input.method}`);
    console.log(`  Unit Price: $${result.unitPrice.toFixed(2)}`);
    console.log(`  Total Price: $${result.totalPrice.toFixed(2)}`);
    console.log(`  Breakdown:`);
    console.log(`    Material: $${result.materialCost.toFixed(2)}`);
    console.log(`    Machining: $${result.machiningCost.toFixed(2)}`);
    console.log(`    Finish: $${result.finishCost.toFixed(2)}`);
    console.log(`    Setup: $${result.setupCost.toFixed(2)}`);
    console.log(`    Markup: $${result.markup.toFixed(2)}`);
    console.log('-----------------------------------');
});

console.log('\n✅ Pricing Tests Completed');
