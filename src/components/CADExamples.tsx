import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Download } from 'lucide-react';

export function CADExamples() {
  const generateSampleSTL = (name: string, length: number, width: number, height: number) => {
    // Generate a simple rectangular box STL (ASCII format)
    const stl = `solid ${name}
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex ${length} 0 0
      vertex ${length} ${width} 0
    endloop
  endfacet
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex ${length} ${width} 0
      vertex 0 ${width} 0
    endloop
  endfacet
  facet normal 0 0 1
    outer loop
      vertex 0 0 ${height}
      vertex ${length} ${width} ${height}
      vertex ${length} 0 ${height}
    endloop
  endfacet
  facet normal 0 0 1
    outer loop
      vertex 0 0 ${height}
      vertex 0 ${width} ${height}
      vertex ${length} ${width} ${height}
    endloop
  endfacet
  facet normal 0 -1 0
    outer loop
      vertex 0 0 0
      vertex ${length} 0 0
      vertex ${length} 0 ${height}
    endloop
  endfacet
  facet normal 0 -1 0
    outer loop
      vertex 0 0 0
      vertex ${length} 0 ${height}
      vertex 0 0 ${height}
    endloop
  endfacet
  facet normal 0 1 0
    outer loop
      vertex 0 ${width} 0
      vertex ${length} ${width} ${height}
      vertex ${length} ${width} 0
    endloop
  endfacet
  facet normal 0 1 0
    outer loop
      vertex 0 ${width} 0
      vertex 0 ${width} ${height}
      vertex ${length} ${width} ${height}
    endloop
  endfacet
  facet normal -1 0 0
    outer loop
      vertex 0 0 0
      vertex 0 ${width} 0
      vertex 0 ${width} ${height}
    endloop
  endfacet
  facet normal -1 0 0
    outer loop
      vertex 0 0 0
      vertex 0 ${width} ${height}
      vertex 0 0 ${height}
    endloop
  endfacet
  facet normal 1 0 0
    outer loop
      vertex ${length} 0 0
      vertex ${length} ${width} ${height}
      vertex ${length} ${width} 0
    endloop
  endfacet
  facet normal 1 0 0
    outer loop
      vertex ${length} 0 0
      vertex ${length} 0 ${height}
      vertex ${length} ${width} ${height}
    endloop
  endfacet
endsolid ${name}`;

    return stl;
  };

  const downloadSample = (name: string, length: number, width: number, height: number) => {
    const stlContent = generateSampleSTL(name, length, width, height);
    const blob = new Blob([stlContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.stl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const samples = [
    { name: 'bracket', length: 100, width: 50, height: 20, description: 'Small mounting bracket' },
    { name: 'plate', length: 200, width: 150, height: 10, description: 'Standard mounting plate' },
    { name: 'housing', length: 150, width: 100, height: 75, description: 'Electronic housing' },
  ];

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Sample CAD Files</CardTitle>
        <CardDescription>
          Download sample STL files to test the CAD upload feature
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {samples.map((sample) => (
            <div key={sample.name} className="border rounded-lg p-3">
              <h4 className="text-gray-900 capitalize mb-1">{sample.name}</h4>
              <p className="text-sm text-gray-600 mb-2">{sample.description}</p>
              <p className="text-xs text-gray-500 mb-3">
                {sample.length} × {sample.width} × {sample.height} mm
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadSample(sample.name, sample.length, sample.width, sample.height)}
                className="w-full"
              >
                <Download className="w-3 h-3 mr-2" />
                Download STL
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
