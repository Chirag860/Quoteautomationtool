import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Separator } from './ui/separator';
import { Download, Printer } from 'lucide-react';
import { PartSpecification } from '../App';

interface QuotePreviewProps {
  clientInfo: {
    clientName: string;
    clientEmail: string;
    clientCompany: string;
    clientPhone: string;
  };
  parts: PartSpecification[];
  quoteSettings: {
    taxRate: number;
    shippingCost: number;
    notes: string;
  };
}

export function QuotePreview({ clientInfo, parts, quoteSettings }: QuotePreviewProps) {
  const subtotal = parts.reduce((sum, part) => sum + part.totalPrice, 0);
  const taxAmount = (subtotal * quoteSettings.taxRate) / 100;
  const totalAmount = subtotal + taxAmount + quoteSettings.shippingCost;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const quoteData = {
      client: clientInfo,
      parts,
      subtotal,
      tax: { rate: quoteSettings.taxRate, amount: taxAmount },
      shipping: quoteSettings.shippingCost,
      total: totalAmount,
      notes: quoteSettings.notes,
      date: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(quoteData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quote-${clientInfo.clientName.replace(/\s+/g, '-')}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2 print:hidden">
        <Button variant="outline" onClick={handlePrint}>
          <Printer className="w-4 h-4 mr-2" />
          Print
        </Button>
        <Button variant="outline" onClick={handleDownload}>
          <Download className="w-4 h-4 mr-2" />
          Download
        </Button>
      </div>

      <Card className="print:shadow-none">
        <CardHeader className="space-y-1">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">Quote Preview</CardTitle>
              <p className="text-gray-600 mt-1">Valid for 30 days from today</p>
            </div>
            <div className="text-right">
              <div className="text-gray-600 text-sm">Date</div>
              <div className="text-gray-900">{new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Client Information */}
          <div>
            <h3 className="text-gray-900 mb-2">Client Information</h3>
            <div className="bg-gray-50 p-4 rounded-lg space-y-1">
              <p><span className="text-gray-600">Name:</span> {clientInfo.clientName}</p>
              <p><span className="text-gray-600">Email:</span> {clientInfo.clientEmail}</p>
              {clientInfo.clientCompany && (
                <p><span className="text-gray-600">Company:</span> {clientInfo.clientCompany}</p>
              )}
              {clientInfo.clientPhone && (
                <p><span className="text-gray-600">Phone:</span> {clientInfo.clientPhone}</p>
              )}
            </div>
          </div>

          <Separator />

          {/* Parts Table */}
          <div>
            <h3 className="text-gray-900 mb-4">Parts & Specifications</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-3 text-gray-900">Part Name</th>
                    <th className="text-left p-3 text-gray-900">Material</th>
                    <th className="text-left p-3 text-gray-900">Finish</th>
                    <th className="text-right p-3 text-gray-900">Qty</th>
                    <th className="text-right p-3 text-gray-900">Unit Price</th>
                    <th className="text-right p-3 text-gray-900">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map((part, index) => (
                    <tr key={part.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="p-3">
                        <div className="text-gray-900">{part.partName}</div>
                        <div className="text-sm text-gray-600">
                          {part.dimensions.length} × {part.dimensions.width} × {part.dimensions.height} {part.dimensions.unit}
                        </div>
                      </td>
                      <td className="p-3 text-gray-700">{part.material}</td>
                      <td className="p-3 text-gray-700">{part.finish}</td>
                      <td className="p-3 text-right text-gray-700">{part.quantity}</td>
                      <td className="p-3 text-right text-gray-700">${part.unitPrice.toFixed(2)}</td>
                      <td className="p-3 text-right text-gray-900">${part.totalPrice.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Separator />

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full max-w-sm space-y-2">
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Subtotal:</span>
                <span className="text-gray-900">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Tax ({quoteSettings.taxRate}%):</span>
                <span className="text-gray-900">${taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Shipping:</span>
                <span className="text-gray-900">${quoteSettings.shippingCost.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between py-2">
                <span className="text-gray-900">Total Amount:</span>
                <span className="text-gray-900 text-xl">${totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {quoteSettings.notes && (
            <>
              <Separator />
              <div>
                <h3 className="text-gray-900 mb-2">Additional Notes</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">{quoteSettings.notes}</p>
                </div>
              </div>
            </>
          )}

          {/* Footer */}
          <div className="text-center text-sm text-gray-600 pt-4 border-t">
            <p>Thank you for your business!</p>
            <p className="mt-1">This quote is valid for 30 days from the date issued.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
