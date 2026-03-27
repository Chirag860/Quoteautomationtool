import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Plus, Trash2, Settings, Upload, Calculator } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { CADFileUpload } from './CADFileUpload';
import { CADFileData } from '../utils/cadParser';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { CADExamples } from './CADExamples';
import { CADUploadHelp } from './CADUploadHelp';
import { calculatePartPrice, MANUFACTURING_METHODS, PriceBreakdown as PriceBreakdownType } from '../utils/pricingUtils';
import { ThreeDViewer } from './ThreeDViewer';
import { PriceBreakdown } from './PriceBreakdown';
import type { PartSpecification, QuoteSettings } from '../types/quote';

interface PartsSpecificationProps {
  parts: PartSpecification[];
  onPartsChange: (parts: PartSpecification[]) => void;
  quoteSettings: QuoteSettings;
  onSettingsChange: (settings: QuoteSettings) => void;
}

export function PartsSpecification({ parts, onPartsChange, quoteSettings, onSettingsChange }: PartsSpecificationProps) {
  const [currentPart, setCurrentPart] = useState<Partial<PartSpecification>>({
    partName: '',
    material: 'aluminum',
    quantity: 1,
    dimensions: { length: 0, width: 0, height: 0, unit: 'mm' },
    finish: 'none',
    tolerance: 'standard',
    method: 'cnc-milling',
    notes: '',
    complexity: 1,
  });
  const [activeInputTab, setActiveInputTab] = useState('manual');
  const [cadImported, setCadImported] = useState(false);
  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdownType | null>(null);

  // Recalculate price whenever relevant fields change
  useEffect(() => {
    if (currentPart.material && currentPart.quantity && currentPart.dimensions && currentPart.dimensions.length > 0) {
      const volume = currentPart.volume ||
        ((currentPart.dimensions.length * currentPart.dimensions.width * currentPart.dimensions.height) / (currentPart.dimensions.unit === 'mm' ? 1000 : 1));

      const breakdown = calculatePartPrice({
        material: currentPart.material,
        quantity: currentPart.quantity,
        volume: volume,
        surfaceArea: currentPart.surfaceArea,
        dimensions: currentPart.dimensions,
        finish: currentPart.finish || 'none',
        tolerance: currentPart.tolerance || 'standard',
        method: currentPart.method || 'cnc-milling',
        complexity: currentPart.complexity || 1,
      });
      setPriceBreakdown(breakdown);
    } else {
      setPriceBreakdown(null);
    }
  }, [currentPart]);

  const handleAddPart = () => {
    if (!currentPart.partName || !currentPart.material || !currentPart.quantity || !priceBreakdown) {
      toast.error('Please fill in all required fields');
      return;
    }

    const newPart: PartSpecification = {
      id: crypto.randomUUID(),
      partName: currentPart.partName!,
      material: currentPart.material!,
      quantity: currentPart.quantity!,
      dimensions: currentPart.dimensions!,
      finish: currentPart.finish!,
      tolerance: currentPart.tolerance!,
      method: currentPart.method,
      volume: currentPart.volume,
      surfaceArea: currentPart.surfaceArea,
      complexity: currentPart.complexity,
      cadMetadata: currentPart.cadMetadata || (currentPart.cadFileUrl || currentPart.cadFormat || currentPart.volume || currentPart.surfaceArea || currentPart.complexity
        ? {
            fileUrl: currentPart.cadFileUrl,
            format: currentPart.cadFormat,
            volume: currentPart.volume,
            surfaceArea: currentPart.surfaceArea,
            complexity: currentPart.complexity,
            warnings: [],
          }
        : null),
      cadFileUrl: currentPart.cadFileUrl,
      cadFormat: currentPart.cadFormat,
      notes: currentPart.notes || '',
      unitPrice: priceBreakdown.totalPerPart,
      totalPrice: priceBreakdown.totalPrice,
    };

    onPartsChange([...parts, newPart]);
    toast.success('Part added successfully');

    // Reset form
    setCurrentPart({
      partName: '',
      material: 'aluminum',
      quantity: 1,
      dimensions: { length: 0, width: 0, height: 0, unit: 'mm' },
      finish: 'none',
      tolerance: 'standard',
      method: 'cnc-milling',
      notes: '',
      complexity: 1,
      volume: undefined,
      surfaceArea: undefined,
      cadFileUrl: undefined,
      cadFormat: undefined,
    });
    setCadImported(false);
    setPriceBreakdown(null);
  };

  const handleRemovePart = (partId: string) => {
    onPartsChange(parts.filter(p => p.id !== partId));
    toast.success('Part removed');
  };

  const updateCurrentPart = (field: string, value: any) => {
    setCurrentPart(prev => ({ ...prev, [field]: value }));
  };

  const updateDimension = (field: string, value: number) => {
    setCurrentPart(prev => ({
      ...prev,
      dimensions: { ...prev.dimensions!, [field]: value },
      // Clear CAD derived data if manually changing dimensions
      volume: undefined,
      surfaceArea: undefined,
    }));
  };

  const handleCADFileProcessed = (cadData: CADFileData) => {
    setCurrentPart(prev => ({
      ...prev,
      partName: prev.partName || cadData.fileName.replace(/\.[^/.]+$/, ''),
      dimensions: cadData.dimensions,
      volume: cadData.volume, // Use actual mesh volume
      surfaceArea: cadData.surfaceArea,
      complexity: cadData.complexity,
      cadMetadata: {
        fileName: cadData.fileName,
        fileUrl: cadData.url,
        format: cadData.format,
        volume: cadData.volume,
        surfaceArea: cadData.surfaceArea,
        complexity: cadData.complexity,
        vertexCount: cadData.vertexCount,
        faceCount: cadData.faceCount,
        warnings: [],
      },
      cadFileUrl: cadData.url,
      cadFormat: cadData.format,
    }));
    setCadImported(true);
    setActiveInputTab('manual');
    toast.success(`Dimensions extracted: ${cadData.dimensions.length} × ${cadData.dimensions.width} × ${cadData.dimensions.height} ${cadData.dimensions.unit}`);
  };

  return (
    <div className="space-y-6">
      {/* Settings Dialog */}
      <div className="flex justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Settings className="w-4 h-4 mr-2" />
              Quote Settings
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Quote Settings</DialogTitle>
              <DialogDescription>Configure tax rate, shipping, and additional notes</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="taxRate">Tax Rate (%)</Label>
                <Input
                  id="taxRate"
                  type="number"
                  step="0.1"
                  value={quoteSettings.taxRate}
                  onChange={(e) => onSettingsChange({ ...quoteSettings, taxRate: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shippingCost">Shipping Cost ($)</Label>
                <Input
                  id="shippingCost"
                  type="number"
                  step="0.01"
                  value={quoteSettings.shippingCost}
                  onChange={(e) => onSettingsChange({ ...quoteSettings, shippingCost: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quoteNotes">Additional Notes</Label>
                <Textarea
                  id="quoteNotes"
                  placeholder="Terms and conditions, delivery time, etc."
                  value={quoteSettings.notes}
                  onChange={(e) => onSettingsChange({ ...quoteSettings, notes: e.target.value })}
                  rows={4}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Add New Part Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Add Part</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs value={activeInputTab} onValueChange={setActiveInputTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                  <TabsTrigger value="cad" className="gap-2">
                    <Upload className="w-4 h-4" />
                    Upload CAD File
                    <span className="ml-1 px-1.5 py-0.5 bg-blue-600 text-white text-xs rounded">New</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="cad" className="mt-4 space-y-4">
                  <CADFileUpload onFileProcessed={handleCADFileProcessed} />
                  <CADUploadHelp />
                  <CADExamples />
                </TabsContent>

                <TabsContent value="manual" className="mt-4 space-y-4">
                  {cadImported && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
                      <div className="flex-shrink-0 mt-0.5">
                        <Calculator className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-blue-900">
                          <strong>CAD Analysis Complete!</strong>
                          <br />
                          Volume: {currentPart.volume?.toFixed(2)} cm³ | Surface Area: {currentPart.surfaceArea?.toFixed(2)} cm² | Complexity: {currentPart.complexity}/10
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 3D Viewer */}
                  {currentPart.cadFileUrl && (
                    <div className="mb-4">
                      <Label className="mb-2 block">3D Preview</Label>
                      <ThreeDViewer
                        key={currentPart.cadFileUrl}
                        fileUrl={currentPart.cadFileUrl}
                        format={currentPart.cadFormat || 'stl'}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="partName">Part Name *</Label>
                      <Input
                        id="partName"
                        placeholder="Custom Bracket"
                        value={currentPart.partName}
                        onChange={(e) => updateCurrentPart('partName', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity *</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min="1"
                        value={currentPart.quantity}
                        onChange={(e) => updateCurrentPart('quantity', Number(e.target.value))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="material">Material *</Label>
                      <Select value={currentPart.material} onValueChange={(v) => updateCurrentPart('material', v)}>
                        <SelectTrigger id="material">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="aluminum">Aluminum</SelectItem>
                          <SelectItem value="steel">Steel</SelectItem>
                          <SelectItem value="stainless-steel">Stainless Steel</SelectItem>
                          <SelectItem value="brass">Brass</SelectItem>
                          <SelectItem value="copper">Copper</SelectItem>
                          <SelectItem value="titanium">Titanium</SelectItem>
                          <SelectItem value="plastic-abs">Plastic (ABS)</SelectItem>
                          <SelectItem value="plastic-pla">Plastic (PLA)</SelectItem>
                          <SelectItem value="plastic-nylon">Plastic (Nylon)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="method">Manufacturing Method</Label>
                      <Select value={currentPart.method} onValueChange={(v) => updateCurrentPart('method', v)}>
                        <SelectTrigger id="method">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(MANUFACTURING_METHODS).map(([key, value]) => (
                            <SelectItem key={key} value={key}>{value.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="length">Length</Label>
                      <Input
                        id="length"
                        type="number"
                        min="0"
                        step="0.01"
                        value={currentPart.dimensions?.length || 0}
                        onChange={(e) => updateDimension('length', Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="width">Width</Label>
                      <Input
                        id="width"
                        type="number"
                        min="0"
                        step="0.01"
                        value={currentPart.dimensions?.width || 0}
                        onChange={(e) => updateDimension('width', Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="height">Height</Label>
                      <Input
                        id="height"
                        type="number"
                        min="0"
                        step="0.01"
                        value={currentPart.dimensions?.height || 0}
                        onChange={(e) => updateDimension('height', Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit">Unit</Label>
                    <Select
                      value={currentPart.dimensions?.unit}
                      onValueChange={(v) => updateCurrentPart('dimensions', { ...currentPart.dimensions, unit: v })}
                    >
                      <SelectTrigger id="unit">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mm">Millimeters (mm)</SelectItem>
                        <SelectItem value="cm">Centimeters (cm)</SelectItem>
                        <SelectItem value="inch">Inches</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="finish">Finish</Label>
                      <Select value={currentPart.finish} onValueChange={(v) => updateCurrentPart('finish', v)}>
                        <SelectTrigger id="finish">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="anodized">Anodized</SelectItem>
                          <SelectItem value="powder-coated">Powder Coated</SelectItem>
                          <SelectItem value="polished">Polished</SelectItem>
                          <SelectItem value="brushed">Brushed</SelectItem>
                          <SelectItem value="painted">Painted</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tolerance">Tolerance</Label>
                      <Select value={currentPart.tolerance} onValueChange={(v) => updateCurrentPart('tolerance', v)}>
                        <SelectTrigger id="tolerance">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="standard">Standard (±0.1mm)</SelectItem>
                          <SelectItem value="medium">Medium (±0.05mm)</SelectItem>
                          <SelectItem value="tight">Tight (±0.02mm)</SelectItem>
                          <SelectItem value="precision">Precision (±0.01mm)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="partNotes">Part Notes</Label>
                    <Textarea
                      id="partNotes"
                      placeholder="Additional specifications or requirements"
                      value={currentPart.notes}
                      onChange={(e) => updateCurrentPart('notes', e.target.value)}
                      rows={3}
                    />
                  </div>

                  <Button onClick={handleAddPart} className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Part to Quote
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Price Breakdown Panel */}
        <div className="lg:col-span-1">
          {priceBreakdown ? (
            <PriceBreakdown breakdown={priceBreakdown} />
          ) : (
            <Card className="bg-gray-50 border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center h-full py-12 text-gray-400">
                <Calculator className="w-12 h-12 mb-2 opacity-20" />
                <p className="text-sm text-center">Enter part details to see price breakdown</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Parts List */}
      {parts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Parts in Quote ({parts.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {parts.map((part) => (
                <div key={part.id} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-gray-900 font-medium">{part.partName}</h4>
                        <span className="text-gray-600 text-sm bg-gray-200 px-2 py-0.5 rounded-full">Qty: {part.quantity}</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-sm text-gray-600">
                        <div>Material: {part.material}</div>
                        <div>Method: {MANUFACTURING_METHODS[part.method || 'cnc-milling']?.name}</div>
                        <div>Finish: {part.finish}</div>
                        <div>
                          Size: {part.dimensions.length} × {part.dimensions.width} × {part.dimensions.height} {part.dimensions.unit}
                        </div>
                      </div>
                      {part.notes && (
                        <p className="text-sm text-gray-600 mt-2">Notes: {part.notes}</p>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <div className="text-lg font-bold text-gray-900">${part.totalPrice.toFixed(2)}</div>
                      <div className="text-sm text-gray-600">${part.unitPrice.toFixed(2)} each</div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemovePart(part.id)}
                        className="mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
