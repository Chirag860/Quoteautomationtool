import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { PriceBreakdown as PriceBreakdownType } from '../utils/pricingUtils';
import { Separator } from './ui/separator';
import { Info } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from './ui/tooltip';

interface PriceBreakdownProps {
    breakdown: PriceBreakdownType;
    currency?: string;
}

export function PriceBreakdown({ breakdown, currency = '$' }: PriceBreakdownProps) {
    return (
        <Card className="bg-gray-50 border-gray-200">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                    Price Breakdown
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {/* Cost Components */}
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-600 flex items-center gap-1">
                            Material Cost
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <Info className="w-3 h-3 text-gray-400" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Based on volume and material density</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </span>
                        <span className="font-medium">{currency}{breakdown.materialCost.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-gray-600 flex items-center gap-1">
                            Machining
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <Info className="w-3 h-3 text-gray-400" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Estimated machine time based on complexity</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </span>
                        <span className="font-medium">{currency}{breakdown.machiningCost.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-gray-600">Finish</span>
                        <span className="font-medium">{currency}{breakdown.finishCost.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-gray-600">Labor & Handling</span>
                        <span className="font-medium">{currency}{breakdown.laborCost.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-gray-600">Setup (amortized)</span>
                        <span className="font-medium">{currency}{breakdown.setupCost.toFixed(2)}</span>
                    </div>
                </div>

                <Separator />

                {/* Subtotal & Markup */}
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-500">
                        <span>Subtotal</span>
                        <span>{currency}{breakdown.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                        <span>Margin</span>
                        <span>{currency}{breakdown.markupAmount.toFixed(2)}</span>
                    </div>
                </div>

                <Separator />

                {/* Total per Part */}
                <div className="flex justify-between items-baseline">
                    <span className="font-medium text-gray-900">Unit Price</span>
                    <span className="text-lg font-bold text-gray-900">
                        {currency}{breakdown.totalPerPart.toFixed(2)}
                    </span>
                </div>

                {/* Quantity Discount */}
                {breakdown.quantityDiscount > 0 && (
                    <div className="bg-green-50 text-green-700 px-3 py-2 rounded-md text-sm flex justify-between items-center">
                        <span className="flex items-center gap-1">
                            <span className="font-bold">Quantity Discount</span>
                        </span>
                        <span className="font-bold">-{currency}{breakdown.quantityDiscount.toFixed(2)}</span>
                    </div>
                )}

                {/* Final Total */}
                <div className="pt-2 border-t border-gray-200">
                    <div className="flex justify-between items-baseline">
                        <span className="font-bold text-gray-900">Total Price</span>
                        <span className="text-xl font-bold text-blue-600">
                            {currency}{breakdown.finalTotal.toFixed(2)}
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
