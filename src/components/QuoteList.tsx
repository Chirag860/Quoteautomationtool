import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Eye, Trash2, Search, Download } from 'lucide-react';
import { QuotePreview } from './QuotePreview';
import { toast } from 'sonner';
import type { Quote } from '../types/quote';

interface QuoteListProps {
  quotes: Quote[];
  onUpdate: (quote: Quote) => void;
  onDelete: (quoteId: string) => void;
}

export function QuoteList({ quotes, onUpdate, onDelete }: QuoteListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const filteredQuotes = quotes.filter(quote => {
    const matchesSearch = 
      quote.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.clientEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.quoteNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.clientCompany.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || quote.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleViewQuote = (quote: Quote) => {
    setSelectedQuote(quote);
    setViewDialogOpen(true);
  };

  const handleDeleteQuote = (quoteId: string, quoteName: string) => {
    if (window.confirm(`Are you sure you want to delete the quote for ${quoteName}?`)) {
      onDelete(quoteId);
      toast.success('Quote deleted successfully');
    }
  };

  const handleStatusChange = (quote: Quote, newStatus: string) => {
    const updatedQuote = { ...quote, status: newStatus as Quote['status'] };
    onUpdate(updatedQuote);
    toast.success(`Quote status updated to ${newStatus}`);
  };

  const handleExportQuote = (quote: Quote) => {
    const blob = new Blob([JSON.stringify(quote, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quote.quoteNumber}-${quote.clientName.replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Quote exported successfully');
  };

  const getStatusColor = (status: Quote['status']) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>All Quotes</CardTitle>
          <CardDescription>Manage and track all client quotes</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Search by client, email, or quote number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quotes Table */}
          {filteredQuotes.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No quotes found</p>
              <p className="text-sm text-gray-400 mt-1">
                {quotes.length === 0
                  ? 'Create your first quote to get started'
                  : 'Try adjusting your search or filters'}
              </p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quote #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Parts</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredQuotes.map((quote) => (
                    <TableRow key={quote.id}>
                      <TableCell>{quote.quoteNumber}</TableCell>
                      <TableCell>
                        <div>
                          <div className="text-gray-900">{quote.clientName}</div>
                          <div className="text-sm text-gray-500">{quote.clientEmail}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-700">{quote.clientCompany || '-'}</TableCell>
                      <TableCell className="text-gray-700">{quote.parts.length}</TableCell>
                      <TableCell className="text-right text-gray-900">
                        ${quote.totalAmount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={quote.status}
                          onValueChange={(value) => handleStatusChange(quote, value)}
                        >
                          <SelectTrigger className="w-[120px]">
                            <Badge className={getStatusColor(quote.status)}>
                              {quote.status}
                            </Badge>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="accepted">Accepted</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(quote.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewQuote(quote)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExportQuote(quote)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteQuote(quote.id, quote.clientName)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Quote Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Quote Details</DialogTitle>
            <DialogDescription>
              {selectedQuote && `${selectedQuote.quoteNumber} - ${selectedQuote.clientName}`}
            </DialogDescription>
          </DialogHeader>
          {selectedQuote && (
            <QuotePreview
              clientInfo={{
                clientName: selectedQuote.clientName,
                clientEmail: selectedQuote.clientEmail,
                clientCompany: selectedQuote.clientCompany,
                clientPhone: selectedQuote.clientPhone,
              }}
              parts={selectedQuote.parts}
              quoteSettings={{
                taxRate: selectedQuote.taxRate,
                shippingCost: selectedQuote.shippingCost,
                notes: selectedQuote.notes,
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
