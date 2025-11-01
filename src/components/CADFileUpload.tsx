import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Upload, FileIcon, X, CheckCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { parseCADFile, CADFileData } from '../utils/cadParser';
import { validateCADFile, validateDimensions, estimateProcessingTime } from '../utils/cadValidation';

interface CADFileUploadProps {
  onFileProcessed: (data: CADFileData) => void;
}

interface ProcessedData extends CADFileData {
  displayInfo: boolean;
}

export function CADFileUpload({ onFileProcessed }: CADFileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [cadData, setCadData] = useState<CADFileData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    // Validate file
    const validation = validateCADFile(selectedFile);
    if (!validation.valid) {
      toast.error(validation.error || 'Invalid file');
      return;
    }

    if (validation.warning) {
      toast.warning(validation.warning);
    }

    setFile(selectedFile);
    setProcessed(false);
  };

  const handleProcess = async () => {
    if (!file) return;

    setProcessing(true);
    try {
      const fileData = await parseCADFile(file);
      
      if (fileData) {
        // Validate extracted dimensions
        const dimValidation = validateDimensions(fileData.dimensions);
        if (!dimValidation.valid) {
          toast.error(dimValidation.error || 'Invalid dimensions');
          setProcessing(false);
          return;
        }
        
        if (dimValidation.warning) {
          toast.warning(dimValidation.warning);
        }
        
        setCadData(fileData);
        onFileProcessed(fileData);
        setProcessed(true);
        toast.success('CAD file processed successfully!');
      } else {
        toast.error('Failed to process CAD file. Please check the file format.');
      }
    } catch (error) {
      console.error('Error processing CAD file:', error);
      toast.error('Error processing file. Please try a different file.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRemove = () => {
    setFile(null);
    setProcessed(false);
    setCadData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      const fakeEvent = {
        target: { files: [droppedFile] },
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileSelect(fakeEvent);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload CAD File</CardTitle>
        <CardDescription>
          Upload a CAD file (STL, OBJ, STEP, IGES) to automatically extract part dimensions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!file ? (
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors cursor-pointer"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-700 mb-1">
              Click to upload or drag and drop
            </p>
            <p className="text-sm text-gray-500">
              STL, OBJ, STEP, or IGES files
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".stl,.obj,.step,.stp,.iges,.igs"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <FileIcon className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB • Est. {estimateProcessingTime(file.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {processed && (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemove}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {!processed && (
              <div className="space-y-2">
                <Button
                  onClick={handleProcess}
                  disabled={processing}
                  className="w-full"
                >
                  {processing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    'Process CAD File'
                  )}
                </Button>
                {processing && (
                  <p className="text-xs text-center text-gray-500">
                    Parsing file and extracting dimensions...
                  </p>
                )}
              </div>
            )}

            {processed && cadData && (
              <div className="space-y-3">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-800 text-sm mb-3">
                    ✓ File processed successfully! Part dimensions have been extracted and populated below.
                  </p>
                  <div className="bg-white rounded border border-green-300 p-3 space-y-2 text-sm">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-gray-600">Format:</span>
                        <span className="ml-2 text-gray-900">{cadData.format}</span>
                      </div>
                      {cadData.vertexCount && (
                        <div>
                          <span className="text-gray-600">Vertices:</span>
                          <span className="ml-2 text-gray-900">{cadData.vertexCount.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                    <div className="pt-2 border-t">
                      <p className="text-gray-600 mb-1">Bounding Box Dimensions:</p>
                      <div className="grid grid-cols-3 gap-2 text-gray-900">
                        <div>L: {cadData.dimensions.length} {cadData.dimensions.unit}</div>
                        <div>W: {cadData.dimensions.width} {cadData.dimensions.unit}</div>
                        <div>H: {cadData.dimensions.height} {cadData.dimensions.unit}</div>
                      </div>
                      <p className="text-gray-600 mt-2">
                        Volume: {cadData.volume.toLocaleString()} {cadData.dimensions.unit}³
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1 pt-2 border-t">
          <p><strong>Supported formats:</strong></p>
          <ul className="list-disc list-inside space-y-0.5 ml-2">
            <li><strong>STL</strong> - Most common 3D printing format (ASCII or Binary)</li>
            <li><strong>OBJ</strong> - Wavefront object file</li>
            <li><strong>STEP/STP</strong> - ISO standard for CAD data (requires parsing)</li>
            <li><strong>IGES/IGS</strong> - Older CAD standard (requires parsing)</li>
          </ul>
          <p className="mt-2 text-gray-600">
            Note: The system will extract bounding box dimensions and calculate volume.
            Complex geometries will use approximate dimensions.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
