import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Plus, Trash2, Settings, Upload } from 'lucide-react';
import { PartSpecification } from '../App';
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

interface PartsSpecificationProps {
  parts: PartSpecification[];
  onPartsChange: (parts: PartSpecification[]) => void;
  quoteSettings: {
    taxRate: number;
    shippingCost: number;
    notes: string;
  };
  onSettingsChange: (settings: { taxRate: number; shippingCost: number; notes: string }) => void;
}

const materialPricing: Record<string, number> = {
  'aluminum': 15,
  'steel': 12,
  'stainless-steel': 25,
  'brass': 20,
  'copper': 22,
  'titanium': 45,
  'plastic-abs': 8,
  'plastic-pla': 6,
  'plastic-nylon': 10,
};

const finishPricing: Record<string, number> = {
  'none': 0,
  'anodized': 5,
  'powder-coated': 7,
  'polished': 10,
  'brushed': 8,
  'painted': 6,
};

const tolerancePricing: Record<string, number> = {
  'standard': 1,
  'medium': 1.2,
  'tight': 1.5,
  'precision': 2,
};

export function PartsSpecification({ parts, onPartsChange, quoteSettings, onSettingsChange }: PartsSpecificationProps) {
  const [currentPart, setCurrentPart] = useState<Partial<PartSpecification>>({
    partName: '',
    material: 'aluminum',
    quantity: 1,
    dimensions: { length: 0, width: 0, height: 0, unit: 'mm' },
    finish: 'none',
    tolerance: 'standard',
    notes: '',
  });
  const [activeInputTab, setActiveInputTab] = useState('manual');

  const calculatePartPrice = (part: Partial<PartSpecification>): { unitPrice: number; totalPrice: number } => {
    if (!part.material || !part.quantity || !part.dimensions) {
      return { unitPrice: 0, totalPrice: 0 };
    }

    const volume = (part.dimensions.length || 0) * (part.dimensions.width || 0) * (part.dimensions.height || 0);
    const volumeInCm3 = part.dimensions.unit === 'mm' ? volume / 1000 : volume;
    
    const materialCost = (materialPricing[part.material] || 0) * (volumeInCm3 / 100);
    const finishCost = finishPricing[part.finish || 'none'] || 0;
    const toleranceMultiplier = tolerancePricing[part.tolerance || 'standard'] || 1;
    
    const basePrice = (materialCost + finishCost + 20) * toleranceMultiplier;
    const unitPrice = Math.max(basePrice, 10);
    const totalPrice = unitPrice * (part.quantity || 1);
    
    return { unitPrice: Number(unitPrice.toFixed(2)), totalPrice: Number(totalPrice.toFixed(2)) };
  };

  const handleAddPart = () => {
    if (!currentPart.partName || !currentPart.material || !currentPart.quantity) {
      toast.error('Please fill in all required fields');
      return;
    }

    const { unitPrice, totalPrice } = calculatePartPrice(currentPart);
    
    const newPart: PartSpecification = {
      id: crypto.randomUUID(),
      partName: currentPart.partName!,
      material: currentPart.material!,
      quantity: currentPart.quantity!,
      dimensions: currentPart.dimensions!,
      finish: currentPart.finish!,
      tolerance: currentPart.tolerance!,
      notes: currentPart.notes || '',
      unitPrice,
      totalPrice,
    };

    onPartsChange([...parts, newPart]);
    toast.success('Part added successfully');
    
    setCurrentPart({
      partName: '',
      material: 'aluminum',
      quantity: 1,
      dimensions: { length: 0, width: 0, height: 0, unit: 'mm' },
      finish: 'none',
      tolerance: 'standard',
      notes: '',
    });
    setCadImported(false);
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
    }));
  };

  const [cadImported, setCadImported] = useState(false);

  const handleCADFileProcessed = (cadData: CADFileData) => {
    setCurrentPart(prev => ({
      ...prev,
      partName: prev.partName || cadData.fileName.replace(/\.[^/.]+$/, ''),
      dimensions: cadData.dimensions,
    }));
    setCadImported(true);
    setActiveInputTab('manual'); // Switch to manual tab to show imported data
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
                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm text-blue-900">
                  <strong>CAD dimensions imported!</strong> Part name and dimensions have been populated from your CAD file. You can still adjust any values before adding to the quote.
                </p>
              </div>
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
                        <h4 className="text-gray-900">{part.partName}</h4>
                        <span className="text-gray-600 text-sm">Qty: {part.quantity}</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-sm text-gray-600">
                        <div>Material: {part.material}</div>
                        <div>Finish: {part.finish}</div>
                        <div>Tolerance: {part.tolerance}</div>
                        <div>
                          Size: {part.dimensions.length} × {part.dimensions.width} × {part.dimensions.height} {part.dimensions.unit}
                        </div>
                      </div>
                      {part.notes && (
                        <p className="text-sm text-gray-600 mt-2">Notes: {part.notes}</p>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <div className="text-gray-900">${part.totalPrice.toFixed(2)}</div>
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
