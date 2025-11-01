import { useState, useEffect } from 'react';
import { QuoteBuilder } from './components/QuoteBuilder';
import { QuoteList } from './components/QuoteList';
import { QuickStartGuide } from './components/QuickStartGuide';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { FileText, List } from 'lucide-react';

export interface PartSpecification {
  id: string;
  partName: string;
  material: string;
  quantity: number;
  dimensions: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };
  finish: string;
  tolerance: string;
  notes: string;
  unitPrice: number;
  totalPrice: number;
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
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  notes: string;
}

function App() {
  const [activeTab, setActiveTab] = useState('new-quote');
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    const savedQuotes = localStorage.getItem('quotes');
    if (savedQuotes) {
      setQuotes(JSON.parse(savedQuotes));
    }
  }, []);

  const saveQuote = (quote: Quote) => {
    const updatedQuotes = [...quotes, quote];
    setQuotes(updatedQuotes);
    localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
  };

  const updateQuote = (updatedQuote: Quote) => {
    const updatedQuotes = quotes.map(q => q.id === updatedQuote.id ? updatedQuote : q);
    setQuotes(updatedQuotes);
    localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
  };

  const deleteQuote = (quoteId: string) => {
    const updatedQuotes = quotes.filter(q => q.id !== quoteId);
    setQuotes(updatedQuotes);
    localStorage.setItem('quotes', JSON.stringify(updatedQuotes));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-gray-900">Custom Parts Quote System</h1>
              <p className="text-gray-600 mt-1">Automated quote generation for custom manufacturing</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
              <p className="text-sm text-blue-900">
                <span className="inline-block w-2 h-2 bg-blue-600 rounded-full mr-2"></span>
                <strong>New:</strong> CAD File Upload
              </p>
              <p className="text-xs text-blue-700 mt-0.5">Upload STL, OBJ, STEP files for instant dimensions</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'new-quote' && quotes.length === 0 && (
          <div className="mb-6">
            <QuickStartGuide />
          </div>
        )}
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="new-quote" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              New Quote
            </TabsTrigger>
            <TabsTrigger value="quotes" className="flex items-center gap-2">
              <List className="w-4 h-4" />
              All Quotes ({quotes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new-quote" className="mt-6">
            <QuoteBuilder onSave={saveQuote} />
          </TabsContent>

          <TabsContent value="quotes" className="mt-6">
            <QuoteList 
              quotes={quotes} 
              onUpdate={updateQuote}
              onDelete={deleteQuote}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;
