import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Info, FileCode, Ruler, AlertCircle } from 'lucide-react';

export function CADUploadHelp() {
  return (
    <Alert className="mt-4">
      <Info className="h-4 w-4" />
      <AlertTitle>How CAD Upload Works</AlertTitle>
      <AlertDescription className="mt-2">
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="formats">
            <AccordionTrigger className="text-sm">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4" />
                Supported File Formats
              </div>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2">
              <div className="space-y-2">
                <div>
                  <strong className="text-gray-900">STL (Stereolithography)</strong>
                  <p className="text-gray-600">Most common 3D printing format. Supports both ASCII and Binary formats. Best for quick dimension extraction.</p>
                </div>
                <div>
                  <strong className="text-gray-900">OBJ (Wavefront Object)</strong>
                  <p className="text-gray-600">Common 3D model format. Easy to parse and widely supported by CAD software.</p>
                </div>
                <div>
                  <strong className="text-gray-900">STEP/STP (ISO 10303)</strong>
                  <p className="text-gray-600">Industry standard for CAD data exchange. Contains precise geometric and design data.</p>
                </div>
                <div>
                  <strong className="text-gray-900">IGES/IGS</strong>
                  <p className="text-gray-600">Older CAD standard, still widely used. Contains geometric and annotation data.</p>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="extraction">
            <AccordionTrigger className="text-sm">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4" />
                What Gets Extracted
              </div>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2">
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li><strong>Bounding Box Dimensions:</strong> Length, width, and height of the part</li>
                <li><strong>Volume:</strong> Approximate volume based on bounding box</li>
                <li><strong>Unit Detection:</strong> Automatically detects units (typically mm)</li>
                <li><strong>File Metadata:</strong> Vertex count, face count, and format information</li>
              </ul>
              <p className="text-gray-600 mt-2">
                The system calculates the smallest box that can contain your entire part. For complex geometries, this provides a good approximation for quoting purposes.
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="limitations">
            <AccordionTrigger className="text-sm">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Limitations & Tips
              </div>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2">
              <div className="space-y-2 text-gray-600">
                <p><strong>Complex Geometries:</strong> The system uses bounding box dimensions, which may overestimate size for parts with voids or complex shapes.</p>
                <p><strong>File Size:</strong> Large files (&gt;50MB) may take longer to process. Consider simplifying the mesh if processing is slow.</p>
                <p><strong>Units:</strong> The system assumes millimeters. If your CAD file uses different units, you can adjust after import.</p>
                <p><strong>Verification:</strong> Always review the extracted dimensions before adding to your quote. You can manually adjust if needed.</p>
                <p className="pt-2 border-t"><strong>Best Practice:</strong> Export your CAD files in STL format for the fastest and most accurate results.</p>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </AlertDescription>
    </Alert>
  );
}
