import { Label } from './ui/label';
import { Input } from './ui/input';
import { User, Mail, Building2, Phone } from 'lucide-react';

interface ClientInfo {
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  clientPhone: string;
}

interface ClientInfoFormProps {
  clientInfo: ClientInfo;
  onChange: (info: ClientInfo) => void;
}

export function ClientInfoForm({ clientInfo, onChange }: ClientInfoFormProps) {
  const handleChange = (field: keyof ClientInfo, value: string) => {
    onChange({ ...clientInfo, [field]: value });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="clientName">
            Client Name <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              id="clientName"
              placeholder="John Smith"
              value={clientInfo.clientName}
              onChange={(e) => handleChange('clientName', e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientEmail">
            Email Address <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              id="clientEmail"
              type="email"
              placeholder="john@example.com"
              value={clientInfo.clientEmail}
              onChange={(e) => handleChange('clientEmail', e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientCompany">Company Name</Label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              id="clientCompany"
              placeholder="Acme Corporation"
              value={clientInfo.clientCompany}
              onChange={(e) => handleChange('clientCompany', e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientPhone">Phone Number</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              id="clientPhone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              value={clientInfo.clientPhone}
              onChange={(e) => handleChange('clientPhone', e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
