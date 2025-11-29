import { calculatePartPrice, MANUFACTURING_METHODS } from './pricingUtils';

console.log('🚀 Starting Pricing Logic Tests...\n');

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
    console.log(`    Material: $${result.breakdown.materialCost.toFixed(2)}`);
    console.log(`    Machining: $${result.breakdown.machiningCost.toFixed(2)}`);
    console.log(`    Finish: $${result.breakdown.finishCost.toFixed(2)}`);
    console.log(`    Setup: $${result.breakdown.setupCost.toFixed(2)}`);
    console.log(`    Markup: $${result.breakdown.markup.toFixed(2)}`);
    console.log('-----------------------------------');
});

console.log('\n✅ Pricing Tests Completed');
