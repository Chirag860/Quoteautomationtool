import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { ClientInfoForm } from './ClientInfoForm';
import { PartsSpecification } from './PartsSpecification';
import { QuotePreview } from './QuotePreview';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import type { PartSpecification, Quote, QuoteClientInfo, QuoteSettings } from '../types/quote';

interface QuoteBuilderProps {
  onSave: (quote: Quote) => void;
  existingQuote?: Quote;
}

export function QuoteBuilder({ onSave, existingQuote }: QuoteBuilderProps) {
  const [step, setStep] = useState(1);
  const [clientInfo, setClientInfo] = useState<QuoteClientInfo>({
    clientName: existingQuote?.clientName || '',
    clientEmail: existingQuote?.clientEmail || '',
    clientCompany: existingQuote?.clientCompany || '',
    clientPhone: existingQuote?.clientPhone || '',
  });
  const [parts, setParts] = useState<PartSpecification[]>(existingQuote?.parts || []);
  const [quoteSettings, setQuoteSettings] = useState<QuoteSettings>({
    taxRate: existingQuote?.taxRate || 8.5,
    shippingCost: existingQuote?.shippingCost || 0,
    notes: existingQuote?.notes || '',
  });

  const generateQuoteNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `Q${year}${month}-${random}`;
  };

  const calculateTotals = () => {
    const subtotal = parts.reduce((sum, part) => sum + part.totalPrice, 0);
    const taxAmount = (subtotal * quoteSettings.taxRate) / 100;
    const totalAmount = subtotal + taxAmount + quoteSettings.shippingCost;
    return { subtotal, taxAmount, totalAmount };
  };

  const handleSaveQuote = () => {
    if (!clientInfo.clientName || !clientInfo.clientEmail) {
      toast.error('Please fill in client name and email');
      setStep(1);
      return;
    }

    if (parts.length === 0) {
      toast.error('Please add at least one part');
      setStep(2);
      return;
    }

    const { subtotal, taxAmount, totalAmount } = calculateTotals();
    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + 30);

    const quote: Quote = {
      id: existingQuote?.id || crypto.randomUUID(),
      quoteNumber: existingQuote?.quoteNumber || generateQuoteNumber(),
      ...clientInfo,
      parts,
      subtotal,
      taxRate: quoteSettings.taxRate,
      taxAmount,
      shippingCost: quoteSettings.shippingCost,
      totalAmount,
      validUntil: validUntilDate.toISOString(),
      createdAt: existingQuote?.createdAt || new Date().toISOString(),
      status: 'draft',
      notes: quoteSettings.notes,
    };

    onSave(quote);
    toast.success('Quote saved successfully!');
    
    // Reset form
    setClientInfo({ clientName: '', clientEmail: '', clientCompany: '', clientPhone: '' });
    setParts([]);
    setQuoteSettings({ taxRate: 8.5, shippingCost: 0, notes: '' });
    setStep(1);
  };

  const canProceedToNextStep = () => {
    if (step === 1) {
      return clientInfo.clientName && clientInfo.clientEmail;
    }
    if (step === 2) {
      return parts.length > 0;
    }
    return true;
  };

  const steps = [
    { number: 1, title: 'Client Information', description: 'Enter client details' },
    { number: 2, title: 'Parts Specification', description: 'Add parts and specifications' },
    { number: 3, title: 'Review & Send', description: 'Review and finalize quote' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create New Quote</CardTitle>
          <CardDescription>Follow the steps to generate a custom parts quote</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((s, index) => (
              <div key={s.number} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      step > s.number
                        ? 'bg-green-600 text-white'
                        : step === s.number
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {step > s.number ? <Check className="w-5 h-5" /> : s.number}
                  </div>
                  <div className="text-center mt-2">
                    <div className="text-gray-900 text-sm">{s.title}</div>
                    <div className="text-gray-500 text-xs">{s.description}</div>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`h-1 flex-1 mx-4 transition-colors ${
                      step > s.number ? 'bg-green-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          <div className="mt-8">
            {step === 1 && (
              <ClientInfoForm clientInfo={clientInfo} onChange={setClientInfo} />
            )}
            {step === 2 && (
              <PartsSpecification
                parts={parts}
                onPartsChange={setParts}
                quoteSettings={quoteSettings}
                onSettingsChange={setQuoteSettings}
              />
            )}
            {step === 3 && (
              <QuotePreview
                clientInfo={clientInfo}
                parts={parts}
                quoteSettings={quoteSettings}
              />
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <div className="flex gap-2">
              {step < 3 ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceedToNextStep()}
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSaveQuote}>
                  <Check className="w-4 h-4 mr-2" />
                  Save Quote
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
