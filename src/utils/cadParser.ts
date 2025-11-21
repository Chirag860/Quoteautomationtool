export interface CADFileData {
  fileName: string;
  dimensions: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };
  volume: number; // Actual mesh volume
  surfaceArea: number; // Total surface area
  complexity: number; // 1-10 score
  format: string;
  vertexCount?: number;
  faceCount?: number;
  url?: string; // For 3D viewer
}

interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export async function parseCADFile(file: File): Promise<CADFileData | null> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const fileUrl = URL.createObjectURL(file);

  switch (extension) {
    case 'stl':
      return parseSTL(file, fileUrl);
    case 'obj':
      return parseOBJ(file, fileUrl);
    case 'step':
    case 'stp':
      return parseSTEP(file, fileUrl);
    case 'iges':
    case 'igs':
      return parseIGES(file, fileUrl);
    default:
      return null;
  }
}

// Calculate signed volume of a triangle with respect to origin
function signedVolumeOfTriangle(p1: Vector3, p2: Vector3, p3: Vector3): number {
  return (1.0 / 6.0) * (-p3.x * p2.y * p1.z + p2.x * p3.y * p1.z + p3.x * p1.y * p2.z - p1.x * p3.y * p2.z - p2.x * p1.y * p3.z + p1.x * p2.y * p3.z);
}

// Calculate area of a triangle
function areaOfTriangle(p1: Vector3, p2: Vector3, p3: Vector3): number {
  const ax = p2.x - p1.x;
  const ay = p2.y - p1.y;
  const az = p2.z - p1.z;
  const bx = p3.x - p1.x;
  const by = p3.y - p1.y;
  const bz = p3.z - p1.z;

  const cx = ay * bz - az * by;
  const cy = az * bx - ax * bz;
  const cz = ax * by - ay * bx;

  return 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
}

// Estimate complexity based on vertex count and surface-to-volume ratio
function calculateComplexity(vertexCount: number, volume: number, surfaceArea: number): number {
  // Base score from vertex count (more vertices = more complex)
  let score = Math.log10(vertexCount) * 1.5;

  // Adjust based on surface-to-volume ratio (high ratio = thin/complex parts)
  // Sphere has lowest ratio. Higher ratio means more complex geometry.
  // Ratio = SurfaceArea / Volume^(2/3)
  // Sphere ratio is approx 4.8
  if (volume > 0) {
    const ratio = surfaceArea / Math.pow(volume, 2 / 3);
    if (ratio > 10) score += 1;
    if (ratio > 20) score += 2;
    if (ratio > 50) score += 3;
  }

  // Clamp between 1 and 10
  return Math.max(1, Math.min(10, Math.round(score)));
}

async function parseSTL(file: File, url: string): Promise<CADFileData | null> {
  const arrayBuffer = await file.arrayBuffer();
  const view = new DataView(arrayBuffer);

  // Check if binary STL (first 5 bytes are not "solid")
  const isBinary = arrayBuffer.byteLength > 84 &&
    new TextDecoder().decode(arrayBuffer.slice(0, 5)) !== 'solid';

  if (isBinary) {
    return parseBinarySTL(file.name, view, url);
  } else {
    return parseASCIISTL(file.name, await file.text(), url);
  }
}

function parseBinarySTL(fileName: string, view: DataView, url: string): CADFileData {
  const triangleCount = view.getUint32(80, true);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let totalVolume = 0;
  let totalSurfaceArea = 0;

  let offset = 84;

  for (let i = 0; i < triangleCount; i++) {
    offset += 12; // Skip normal

    const p1 = { x: view.getFloat32(offset, true), y: view.getFloat32(offset + 4, true), z: view.getFloat32(offset + 8, true) };
    offset += 12;
    const p2 = { x: view.getFloat32(offset, true), y: view.getFloat32(offset + 4, true), z: view.getFloat32(offset + 8, true) };
    offset += 12;
    const p3 = { x: view.getFloat32(offset, true), y: view.getFloat32(offset + 4, true), z: view.getFloat32(offset + 8, true) };
    offset += 12;

    // Update bounds
    minX = Math.min(minX, p1.x, p2.x, p3.x);
    minY = Math.min(minY, p1.y, p2.y, p3.y);
    minZ = Math.min(minZ, p1.z, p2.z, p3.z);
    maxX = Math.max(maxX, p1.x, p2.x, p3.x);
    maxY = Math.max(maxY, p1.y, p2.y, p3.y);
    maxZ = Math.max(maxZ, p1.z, p2.z, p3.z);

    // Calculate volume and area
    totalVolume += signedVolumeOfTriangle(p1, p2, p3);
    totalSurfaceArea += areaOfTriangle(p1, p2, p3);

    offset += 2; // Skip attribute
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = Math.abs(totalVolume); // Ensure positive volume

  return {
    fileName,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    surfaceArea: Number(totalSurfaceArea.toFixed(2)),
    complexity: calculateComplexity(triangleCount * 3, volume, totalSurfaceArea),
    format: 'STL (Binary)',
    vertexCount: triangleCount * 3,
    faceCount: triangleCount,
    url
  };
}

function parseASCIISTL(fileName: string, content: string, url: string): CADFileData {
  const lines = content.split('\n');
  const vertices: Vector3[] = [];
  let totalVolume = 0;
  let totalSurfaceArea = 0;

  // Parse vertices first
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

  if (vertices.length === 0) throw new Error('No vertices found in STL file');

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  // Process triangles (every 3 vertices)
  for (let i = 0; i < vertices.length; i += 3) {
    if (i + 2 >= vertices.length) break;

    const p1 = vertices[i];
    const p2 = vertices[i + 1];
    const p3 = vertices[i + 2];

    minX = Math.min(minX, p1.x, p2.x, p3.x);
    minY = Math.min(minY, p1.y, p2.y, p3.y);
    minZ = Math.min(minZ, p1.z, p2.z, p3.z);
    maxX = Math.max(maxX, p1.x, p2.x, p3.x);
    maxY = Math.max(maxY, p1.y, p2.y, p3.y);
    maxZ = Math.max(maxZ, p1.z, p2.z, p3.z);

    totalVolume += signedVolumeOfTriangle(p1, p2, p3);
    totalSurfaceArea += areaOfTriangle(p1, p2, p3);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = Math.abs(totalVolume);

  return {
    fileName,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    surfaceArea: Number(totalSurfaceArea.toFixed(2)),
    complexity: calculateComplexity(vertices.length, volume, totalSurfaceArea),
    format: 'STL (ASCII)',
    vertexCount: vertices.length,
    faceCount: vertices.length / 3,
    url
  };
}

async function parseOBJ(file: File, url: string): Promise<CADFileData> {
  const content = await file.text();
  const lines = content.split('\n');
  const vertices: Vector3[] = [];
  const faces: number[][] = [];

  // First pass: read all vertices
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
    } else if (trimmed.startsWith('f ')) {
      const parts = trimmed.split(/\s+/);
      const faceIndices = parts.slice(1).map(p => parseInt(p.split('/')[0]) - 1);
      faces.push(faceIndices);
    }
  }

  if (vertices.length === 0) throw new Error('No vertices found in OBJ file');

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  // Calculate bounds
  for (const v of vertices) {
    minX = Math.min(minX, v.x);
    minY = Math.min(minY, v.y);
    minZ = Math.min(minZ, v.z);
    maxX = Math.max(maxX, v.x);
    maxY = Math.max(maxY, v.y);
    maxZ = Math.max(maxZ, v.z);
  }

  let totalVolume = 0;
  let totalSurfaceArea = 0;

  // Calculate volume/area from faces
  for (const face of faces) {
    if (face.length >= 3) {
      // Triangulate face if needed (fan method)
      for (let i = 1; i < face.length - 1; i++) {
        const p1 = vertices[face[0]];
        const p2 = vertices[face[i]];
        const p3 = vertices[face[i + 1]];

        if (p1 && p2 && p3) {
          totalVolume += signedVolumeOfTriangle(p1, p2, p3);
          totalSurfaceArea += areaOfTriangle(p1, p2, p3);
        }
      }
    }
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = Math.abs(totalVolume);

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    surfaceArea: Number(totalSurfaceArea.toFixed(2)),
    complexity: calculateComplexity(vertices.length, volume, totalSurfaceArea),
    format: 'OBJ',
    vertexCount: vertices.length,
    faceCount: faces.length,
    url
  };
}

async function parseSTEP(file: File, url: string): Promise<CADFileData> {
  // STEP parsing is limited, fallback to bounding box estimation
  const content = await file.text();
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
    return {
      fileName: file.name,
      dimensions: { length: 100, width: 100, height: 50, unit: 'mm' },
      volume: 500000,
      surfaceArea: 20000,
      complexity: 5,
      format: 'STEP (Estimated)',
      url
    };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    minZ = Math.min(minZ, p.z);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
    maxZ = Math.max(maxZ, p.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height * 0.5; // Estimate 50% fill of bounding box
  const surfaceArea = 2 * (length * width + length * height + width * height);

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    surfaceArea: Number(surfaceArea.toFixed(2)),
    complexity: calculateComplexity(points.length, volume, surfaceArea),
    format: 'STEP',
    vertexCount: points.length,
    url
  };
}

async function parseIGES(file: File, url: string): Promise<CADFileData> {
  // IGES parsing is limited, fallback to bounding box estimation
  const content = await file.text();
  const lines = content.split('\n');
  const dataLines = lines.filter(l => l.charAt(72) === 'D' || l.charAt(72) === 'P');
  const coordinatePattern = /([-\d.E+]+),([-\d.E+]+),([-\d.E+]+)/g;
  const points: Vector3[] = [];

  for (const line of dataLines) {
    let match;
    while ((match = coordinatePattern.exec(line)) !== null) {
      const x = parseFloat(match[1]);
      const y = parseFloat(match[2]);
      const z = parseFloat(match[3]);
      if (!isNaN(x) && !isNaN(y) && !isNaN(z) && Math.abs(x) < 1e10) {
        points.push({ x, y, z });
      }
    }
  }

  if (points.length === 0) {
    return {
      fileName: file.name,
      dimensions: { length: 100, width: 100, height: 50, unit: 'mm' },
      volume: 500000,
      surfaceArea: 20000,
      complexity: 5,
      format: 'IGES (Estimated)',
      url
    };
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    minZ = Math.min(minZ, p.z);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
    maxZ = Math.max(maxZ, p.z);
  }

  const length = maxX - minX;
  const width = maxY - minY;
  const height = maxZ - minZ;
  const volume = length * width * height * 0.5; // Estimate 50% fill
  const surfaceArea = 2 * (length * width + length * height + width * height);

  return {
    fileName: file.name,
    dimensions: {
      length: Number(length.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
      unit: 'mm',
    },
    volume: Number(volume.toFixed(2)),
    surfaceArea: Number(surfaceArea.toFixed(2)),
    complexity: calculateComplexity(points.length, volume, surfaceArea),
    format: 'IGES',
    vertexCount: points.length,
    url
  };
}
