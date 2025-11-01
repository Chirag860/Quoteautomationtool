/**
 * CAD File Validation Utilities
 * 
 * Provides validation and error checking for CAD file uploads
 */

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
}

/**
 * Validate file before processing
 */
export function validateCADFile(file: File): ValidationResult {
  // Check file size
  const maxSize = 100 * 1024 * 1024; // 100MB
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'File size exceeds 100MB. Please use a smaller file or simplify your model.',
    };
  }

  // Warn for large files
  const warnSize = 20 * 1024 * 1024; // 20MB
  if (file.size > warnSize) {
    return {
      valid: true,
      warning: 'Large file detected. Processing may take 10-15 seconds.',
    };
  }

  // Check file extension
  const extension = file.name.split('.').pop()?.toLowerCase();
  const supportedFormats = ['stl', 'obj', 'step', 'stp', 'iges', 'igs'];
  
  if (!extension || !supportedFormats.includes(extension)) {
    return {
      valid: false,
      error: `Unsupported file format: .${extension}. Supported formats: STL, OBJ, STEP, IGES.`,
    };
  }

  return { valid: true };
}

/**
 * Validate extracted dimensions
 */
export function validateDimensions(dimensions: {
  length: number;
  width: number;
  height: number;
}): ValidationResult {
  const { length, width, height } = dimensions;

  // Check for zero or negative dimensions
  if (length <= 0 || width <= 0 || height <= 0) {
    return {
      valid: false,
      error: 'Invalid dimensions detected. All dimensions must be greater than zero.',
    };
  }

  // Check for unreasonably large dimensions (>10 meters)
  const maxDimension = 10000; // 10 meters in mm
  if (length > maxDimension || width > maxDimension || height > maxDimension) {
    return {
      valid: false,
      error: 'Dimensions exceed maximum size (10m). Please check your CAD file units.',
    };
  }

  // Check for very small dimensions (<0.1mm)
  const minDimension = 0.1;
  if (length < minDimension || width < minDimension || height < minDimension) {
    return {
      valid: true,
      warning: 'Very small dimensions detected. Please verify the units are correct (should be millimeters).',
    };
  }

  return { valid: true };
}

/**
 * Suggest unit conversion if dimensions seem incorrect
 */
export function suggestUnitConversion(dimensions: {
  length: number;
  width: number;
  height: number;
}): string | null {
  const { length, width, height } = dimensions;
  const avgDimension = (length + width + height) / 3;

  // If average dimension is very large (likely inches converted to mm)
  if (avgDimension > 5000) {
    return 'Dimensions seem very large. If your CAD file uses inches, consider dividing by 25.4 to convert to millimeters.';
  }

  // If average dimension is very small (likely meters/cm without conversion)
  if (avgDimension < 1) {
    return 'Dimensions seem very small. If your CAD file uses meters or centimeters, adjust the unit accordingly.';
  }

  return null;
}

/**
 * Format dimension for display
 */
export function formatDimension(value: number, unit: string = 'mm'): string {
  if (value < 1) {
    return `${value.toFixed(3)} ${unit}`;
  } else if (value < 10) {
    return `${value.toFixed(2)} ${unit}`;
  } else {
    return `${value.toFixed(1)} ${unit}`;
  }
}

/**
 * Estimate processing time based on file size
 */
export function estimateProcessingTime(fileSize: number): string {
  const sizeMB = fileSize / (1024 * 1024);
  
  if (sizeMB < 1) return '< 1 second';
  if (sizeMB < 5) return '1-2 seconds';
  if (sizeMB < 10) return '2-5 seconds';
  if (sizeMB < 20) return '5-10 seconds';
  return '10-15 seconds';
}

/**
 * Get file format description
 */
export function getFormatDescription(extension: string): string {
  const descriptions: Record<string, string> = {
    'stl': 'Stereolithography - Most common 3D printing format',
    'obj': 'Wavefront Object - Standard 3D model format',
    'step': 'STEP (ISO 10303) - Industry standard CAD format',
    'stp': 'STEP (ISO 10303) - Industry standard CAD format',
    'iges': 'IGES - Legacy CAD exchange format',
    'igs': 'IGES - Legacy CAD exchange format',
  };
  
  return descriptions[extension.toLowerCase()] || 'Unknown format';
}
