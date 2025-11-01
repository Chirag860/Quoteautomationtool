import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { FileUp, Edit, DollarSign, Send } from 'lucide-react';

export function QuickStartGuide() {
  const steps = [
    {
      icon: FileUp,
      title: 'Upload CAD or Enter Manually',
      description: 'Upload STL/OBJ/STEP files for automatic dimension extraction, or enter part details manually.',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      icon: Edit,
      title: 'Specify Materials & Finishes',
      description: 'Choose from aluminum, steel, titanium, plastics, and various surface finishes.',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      icon: DollarSign,
      title: 'Review Automatic Pricing',
      description: 'Prices calculated based on volume, material costs, finish, and tolerance requirements.',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      icon: Send,
      title: 'Save & Send Quote',
      description: 'Generate professional quotes with detailed breakdowns, ready to send to clients.',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>How It Works</CardTitle>
        <CardDescription>Create professional quotes in 4 simple steps</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <div className="flex flex-col h-full">
                <div className={`${step.bgColor} rounded-lg p-4 flex-1`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`${step.color} ${step.bgColor} p-2 rounded-lg`}>
                      <step.icon className="w-5 h-5" />
                    </div>
                    <span className={`text-sm ${step.color}`}>Step {index + 1}</span>
                  </div>
                  <h4 className="text-gray-900 text-sm mb-1">{step.title}</h4>
                  <p className="text-xs text-gray-600">{step.description}</p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-2 transform -translate-y-1/2 z-10">
                  <div className="w-4 h-4 rotate-45 transform translate-x-1/2 bg-gray-200"></div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
