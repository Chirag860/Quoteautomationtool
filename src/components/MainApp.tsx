import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { QuoteBuilder } from './QuoteBuilder';
import { QuoteList } from './QuoteList';
import { QuickStartGuide } from './QuickStartGuide';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { FileText, List, LogOut, User } from 'lucide-react';
import { api } from '../services/apiClient';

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
    method?: string; // Manufacturing method
    volume?: number; // Actual volume in cm3
    surfaceArea?: number; // Surface area in cm2
    complexity?: number; // Complexity score 1-10
    cadFileUrl?: string; // URL for 3D viewer
    cadFormat?: string; // Format for 3D viewer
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

export const MainApp = () => {
    const [activeTab, setActiveTab] = useState('new-quote');
    const [quotes, setQuotes] = useState<Quote[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user, logout } = useAuth();

    // Fetch quotes from API
    useEffect(() => {
        fetchQuotes();
    }, []);

    const fetchQuotes = async () => {
        try {
            setIsLoading(true);
            const response = await api.quotes.getAll();
            setQuotes(response.data.data);
        } catch (error) {
            console.error('Failed to fetch quotes:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const saveQuote = async (quote: Quote) => {
        try {
            await api.quotes.create(quote);
            await fetchQuotes(); // Refresh list
            setActiveTab('quotes'); // Switch to quotes tab
        } catch (error) {
            console.error('Failed to save quote:', error);
            throw error;
        }
    };

    const updateQuote = async (updatedQuote: Quote) => {
        try {
            await api.quotes.update(updatedQuote.id, {
                status: updatedQuote.status,
                notes: updatedQuote.notes,
                validUntil: updatedQuote.validUntil,
            });
            await fetchQuotes(); // Refresh list
        } catch (error) {
            console.error('Failed to update quote:', error);
            throw error;
        }
    };

    const deleteQuote = async (quoteId: string) => {
        try {
            await api.quotes.delete(quoteId);
            await fetchQuotes(); // Refresh list
        } catch (error) {
            console.error('Failed to delete quote:', error);
            throw error;
        }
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
                        <div className="flex items-center gap-4">
                            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
                                <p className="text-sm text-blue-900">
                                    <span className="inline-block w-2 h-2 bg-blue-600 rounded-full mr-2"></span>
                                    <strong>New:</strong> CAD File Upload
                                </p>
                                <p className="text-xs text-blue-700 mt-0.5">Upload STL, OBJ, STEP files for instant dimensions</p>
                            </div>

                            {/* User Menu */}
                            <div className="flex items-center gap-3">
                                <div className="text-right">
                                    <p className="text-sm font-medium text-gray-900">
                                        {user?.firstName} {user?.lastName}
                                    </p>
                                    <p className="text-xs text-gray-500">{user?.role}</p>
                                </div>
                                <button
                                    onClick={logout}
                                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                                    title="Logout"
                                >
                                    <LogOut className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {activeTab === 'new-quote' && quotes.length === 0 && !isLoading && (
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
                        {isLoading ? (
                            <div className="text-center py-12">
                                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                <p className="mt-4 text-gray-600">Loading quotes...</p>
                            </div>
                        ) : (
                            <QuoteList
                                quotes={quotes}
                                onUpdate={updateQuote}
                                onDelete={deleteQuote}
                            />
                        )}
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
};
