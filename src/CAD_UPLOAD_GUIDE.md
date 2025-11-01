# CAD File Upload Feature

## Overview

The Quote Automation System now supports CAD file uploads, allowing you to automatically extract part dimensions and specifications from common CAD file formats. This feature significantly speeds up the quoting process by eliminating manual dimension entry.

## Supported File Formats

### STL (Stereolithography) - **Recommended**
- **Binary STL**: Fast processing, compact file size
- **ASCII STL**: Human-readable, larger file size
- **Best for**: 3D printing files, quick dimension extraction
- **Accuracy**: High - precise vertex coordinates

### OBJ (Wavefront Object)
- Standard 3D model format
- Widely supported by CAD and 3D modeling software
- **Best for**: Exported 3D models from Blender, Maya, etc.
- **Accuracy**: High - precise vertex coordinates

### STEP/STP (ISO 10303-21)
- Industry standard for CAD data exchange
- Contains precise geometric and design data
- **Best for**: Professional CAD files from SolidWorks, AutoCAD, etc.
- **Accuracy**: Medium - extracts coordinate points from file

### IGES/IGS (Initial Graphics Exchange Specification)
- Older CAD standard, still widely used
- Contains geometric data and annotations
- **Best for**: Legacy CAD files
- **Accuracy**: Medium - extracts coordinate points from file

## How It Works

1. **Upload**: Drag and drop or click to upload your CAD file
2. **Process**: The system parses the file and extracts:
   - Bounding box dimensions (Length × Width × Height)
   - Volume calculation
   - Vertex and face count (where applicable)
3. **Auto-populate**: Extracted dimensions are automatically filled into the part specification form
4. **Review**: You can review and adjust the dimensions before adding to quote

## What Gets Extracted

### Bounding Box Dimensions
The system calculates the smallest rectangular box that can contain your entire part:
- **Length**: X-axis span (max X - min X)
- **Width**: Y-axis span (max Y - min Y)
- **Height**: Z-axis span (max Z - min Z)

### Volume
Approximate volume based on the bounding box dimensions. This is used for material cost estimation.

### File Metadata
- File format and type
- Number of vertices (STL, OBJ)
- Number of faces/triangles (STL, OBJ)

## Best Practices

### For Most Accurate Results:
1. **Export as STL**: STL files provide the most accurate and fastest parsing
2. **Use Millimeters**: The system assumes millimeters by default
3. **Simplify Complex Models**: Large files (>50MB) may process slowly
4. **Orient Correctly**: Ensure your part is oriented as you want it manufactured

### File Preparation:
1. Export from your CAD software (SolidWorks, Fusion 360, AutoCAD, etc.)
2. Choose STL format for best results
3. Select "Binary" for smaller file size (optional)
4. Ensure units are set to millimeters

### After Upload:
1. Review the extracted dimensions
2. Verify they match your design intent
3. Adjust manually if needed (the system provides a starting point)
4. Fill in material, finish, and tolerance requirements
5. Add to quote

## Limitations

### Bounding Box Approximation
- The system uses bounding box dimensions, which may overestimate size for:
  - Parts with large voids or holes
  - Complex organic shapes
  - Hollow structures

### Unit Detection
- The system assumes millimeters
- If your CAD file uses inches or other units, manually convert after import
- You can change the unit in the dropdown after import

### File Size
- Very large files (>100MB) may be slow to process
- Consider simplifying the mesh or reducing polygon count
- For STEP/IGES files, complex assemblies may not parse perfectly

### Complex Geometries
- Internal features are not analyzed (only external bounding box)
- For precision quotes on complex parts, verify dimensions manually

## Troubleshooting

### File Won't Upload
- Check file format is supported (.stl, .obj, .step, .stp, .iges, .igs)
- Ensure file size is reasonable (<100MB recommended)
- Try converting to STL format

### Incorrect Dimensions
- Verify units in your CAD software before export
- Check part orientation in your CAD file
- For STEP/IGES files, try exporting as STL instead

### Processing Takes Too Long
- Simplify your mesh/model
- Export as Binary STL instead of ASCII
- Reduce polygon count in your 3D modeling software

## Testing the Feature

Sample CAD files are provided in the interface:
1. Navigate to "Parts Specification" step
2. Click "Upload CAD File" tab
3. Scroll down to "Sample CAD Files"
4. Download a sample STL file
5. Upload it to test the feature

## Technical Details

### Parsing Methods

**STL Files:**
- Binary: Direct DataView parsing of triangular mesh data
- ASCII: Text parsing of vertex coordinates
- Extracts all vertex positions and calculates min/max bounds

**OBJ Files:**
- Text parsing of vertex lines (v x y z)
- Calculates bounding box from all vertices

**STEP/IGES Files:**
- Pattern matching for coordinate data
- Extracts CARTESIAN_POINT or coordinate triplets
- Falls back to estimated dimensions if parsing fails

### Performance
- Small files (<5MB): Near-instant processing
- Medium files (5-20MB): 1-3 seconds
- Large files (20-100MB): 5-15 seconds

### Browser Compatibility
- All parsing is done client-side in the browser
- No server upload required
- Works in all modern browsers (Chrome, Firefox, Safari, Edge)

## Future Enhancements

Planned improvements:
- 3D visualization of uploaded parts
- More accurate volume calculation (not just bounding box)
- Support for assemblies (multiple parts)
- Automatic material detection from file metadata
- CAD file version comparison

## Support

If you encounter issues with CAD file uploads:
1. Try exporting your file as STL format
2. Verify your file opens in a 3D viewer
3. Check that dimensions in your CAD software are correct
4. Manually enter dimensions if automatic extraction fails

The CAD upload feature is designed to speed up the quoting process, but manual verification is always recommended for accurate quotes.
