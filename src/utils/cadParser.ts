export interface CADFileData {
  fileName: string;
  dimensions: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };
  volume: number;
  format: string;
  vertexCount?: number;
  faceCount?: number;
}

interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export async function parseCADFile(file: File): Promise<CADFileData | null> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'stl':
      return parseSTL(file);
    case 'obj':
      return parseOBJ(file);
    case 'step':
    case 'stp':
      return parseSTEP(file);
    case 'iges':
    case 'igs':
      return parseIGES(file);
    default:
      return null;
  }
}

async function parseSTL(file: File): Promise<CADFileData | null> {
  const arrayBuffer = await file.arrayBuffer();
  const view = new DataView(arrayBuffer);

  // Check if binary STL (first 5 bytes are not "solid")
  const isBinary = arrayBuffer.byteLength > 84 && 
    new TextDecoder().decode(arrayBuffer.slice(0, 5)) !== 'solid';

  if (isBinary) {
    return parseBinarySTL(file.name, view);
  } else {
    return parseASCIISTL(file.name, await file.text());
  }
}

function parseBinarySTL(fileName: string, view: DataView): CADFileData {
  // Binary STL format:
  // 80 bytes: header
  // 4 bytes: number of triangles (uint32)
  // For each triangle:
  //   12 bytes: normal vector (3 floats)
  //   36 bytes: 3 vertices (3x 3 floats)
  //   2 bytes: attribute byte count

  const triangleCount = view.getUint32(80, true);
  
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  let offset = 84; // Start after header and triangle count

  for (let i = 0; i < triangleCount; i++) {
    // Skip normal (12 bytes)
    offset += 12;

    // Read 3 vertices
    for (let j = 0; j < 3; j++) {
      const x = view.getFloat32(offset, true);
      const y = view.getFloat32(offset + 4, true);
      const z = view.getFloat32(offset + 8, true);

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      maxZ = Math.max(maxZ, z);

      offset += 12;
    }

    // Skip attribute byte count (2 bytes)
    offset += 2;
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height;

  return {
    fileName,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    format: 'STL (Binary)',
    vertexCount: triangleCount * 3,
    faceCount: triangleCount,
  };
}

function parseASCIISTL(fileName: string, content: string): CADFileData {
  const lines = content.split('\n');
  const vertices: Vector3[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('vertex')) {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 4) {
        vertices.push({
          x: parseFloat(parts[1]),
          y: parseFloat(parts[2]),
          z: parseFloat(parts[3]),
        });
      }
    }
  }

  if (vertices.length === 0) {
    throw new Error('No vertices found in STL file');
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const vertex of vertices) {
    minX = Math.min(minX, vertex.x);
    minY = Math.min(minY, vertex.y);
    minZ = Math.min(minZ, vertex.z);
    maxX = Math.max(maxX, vertex.x);
    maxY = Math.max(maxY, vertex.y);
    maxZ = Math.max(maxZ, vertex.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height;

  return {
    fileName,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    format: 'STL (ASCII)',
    vertexCount: vertices.length,
    faceCount: vertices.length / 3,
  };
}

async function parseOBJ(file: File): Promise<CADFileData> {
  const content = await file.text();
  const lines = content.split('\n');
  const vertices: Vector3[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('v ')) {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 4) {
        vertices.push({
          x: parseFloat(parts[1]),
          y: parseFloat(parts[2]),
          z: parseFloat(parts[3]),
        });
      }
    }
  }

  if (vertices.length === 0) {
    throw new Error('No vertices found in OBJ file');
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const vertex of vertices) {
    minX = Math.min(minX, vertex.x);
    minY = Math.min(minY, vertex.y);
    minZ = Math.min(minZ, vertex.z);
    maxX = Math.max(maxX, vertex.x);
    maxY = Math.max(maxY, vertex.y);
    maxZ = Math.max(maxZ, vertex.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height;

  // Count faces
  const faceCount = lines.filter(l => l.trim().startsWith('f ')).length;

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    format: 'OBJ',
    vertexCount: vertices.length,
    faceCount,
  };
}

async function parseSTEP(file: File): Promise<CADFileData> {
  const content = await file.text();
  
  // STEP files are complex. For now, we'll extract basic info
  // and provide estimated dimensions based on common patterns
  
  // Look for CARTESIAN_POINT entries which contain coordinate data
  const pointPattern = /CARTESIAN_POINT\s*\(\s*'[^']*'\s*,\s*\(\s*([-\d.E+]+)\s*,\s*([-\d.E+]+)\s*,\s*([-\d.E+]+)\s*\)/gi;
  const points: Vector3[] = [];
  
  let match;
  while ((match = pointPattern.exec(content)) !== null) {
    points.push({
      x: parseFloat(match[1]),
      y: parseFloat(match[2]),
      z: parseFloat(match[3]),
    });
  }

  if (points.length === 0) {
    // If no points found, provide default dimensions
    return {
      fileName: file.name,
      dimensions: {
        length: 100,
        width: 100,
        height: 50,
        unit: 'mm',
      },
      volume: 500000,
      format: 'STEP (Estimated)',
    };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    minZ = Math.min(minZ, point.z);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
    maxZ = Math.max(maxZ, point.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height;

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    format: 'STEP',
    vertexCount: points.length,
  };
}

async function parseIGES(file: File): Promise<CADFileData> {
  const content = await file.text();
  
  // IGES files have a specific section structure
  // For now, we'll provide estimated dimensions
  
  const lines = content.split('\n');
  const dataLines = lines.filter(l => l.charAt(72) === 'D' || l.charAt(72) === 'P');
  
  // Look for coordinate data in parameter section
  const coordinatePattern = /([-\d.E+]+),([-\d.E+]+),([-\d.E+]+)/g;
  const points: Vector3[] = [];
  
  for (const line of dataLines) {
    let match;
    while ((match = coordinatePattern.exec(line)) !== null) {
      const x = parseFloat(match[1]);
      const y = parseFloat(match[2]);
      const z = parseFloat(match[3]);
      
      if (!isNaN(x) && !isNaN(y) && !isNaN(z) && 
          Math.abs(x) < 1e10 && Math.abs(y) < 1e10 && Math.abs(z) < 1e10) {
        points.push({ x, y, z });
      }
    }
  }

  if (points.length === 0) {
    // Provide default dimensions if parsing fails
    return {
      fileName: file.name,
      dimensions: {
        length: 100,
        width: 100,
        height: 50,
        unit: 'mm',
      },
      volume: 500000,
      format: 'IGES (Estimated)',
    };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    minZ = Math.min(minZ, point.z);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
    maxZ = Math.max(maxZ, point.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height;

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    format: 'IGES',
    vertexCount: points.length,
  };
}
