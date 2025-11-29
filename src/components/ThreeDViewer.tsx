import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage } from '@react-three/drei';
import { Suspense } from 'react';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';

interface ThreeDViewerProps {
    fileUrl: string;
    format: string;
    color?: string;
}

function Model({ fileUrl, format, color = '#ff6b35' }: ThreeDViewerProps) {
    // Use appropriate loader based on format
    // We use useMemo to avoid re-running logic unnecessarily, but useLoader handles caching

    let model;

    try {
        if (format.toLowerCase().includes('stl')) {
            const geom = useLoader(STLLoader, fileUrl);
            // Center geometry
            if (geom) {
                geom.computeBoundingBox();
                const center = new THREE.Vector3();
                geom.boundingBox?.getCenter(center);
                geom.translate(-center.x, -center.y, -center.z);
            }

            model = (
                <mesh geometry={geom} castShadow receiveShadow>
                    <meshStandardMaterial color={color} roughness={0.5} metalness={0.5} />
                </mesh>
            );
        } else if (format.toLowerCase().includes('obj')) {
            const obj = useLoader(OBJLoader, fileUrl);
            model = <primitive object={obj} scale={1} />;
            // Apply material to all children
            obj.traverse((child: THREE.Object3D) => {
                if (child instanceof THREE.Mesh) {
                    child.material = new THREE.MeshStandardMaterial({
                        color: color,
                        roughness: 0.5,
                        metalness: 0.5,
                    });
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
        } else {
            return null;
        }
    } catch (error) {
        console.error('Error loading 3D model:', error);
        return null;
    }

    return <>{model}</>;
}

export function ThreeDViewer({ fileUrl, format, color }: ThreeDViewerProps) {
    if (!fileUrl) return null;

    // Only support STL and OBJ for now
    const isSupported = format.toLowerCase().includes('stl') || format.toLowerCase().includes('obj');

    if (!isSupported) {
        return (
            <div className="flex items-center justify-center h-[50vh] bg-gray-100 rounded-lg border border-gray-200 text-gray-500 shadow-lg">
                3D Preview not available for this format
            </div>
        );
    }

    return (
        <div className="h-[50vh] w-full bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg border border-gray-700 overflow-hidden relative shadow-lg">
            <div className="absolute top-2 right-2 z-10 bg-black/50 backdrop-blur px-3 py-1.5 rounded text-xs font-medium text-white border border-gray-600">
                🎨 Interactive 3D Preview
            </div>
            <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0, 5], fov: 50 }}>
                <Suspense fallback={null}>
                    <Stage
                        environment="city"
                        intensity={0.6}
                        adjustCamera={1.5}
                        center={{ disable: false }}
                    >
                        <Model fileUrl={fileUrl} format={format} color={color} />
                    </Stage>
                    <OrbitControls autoRotate autoRotateSpeed={0.5} makeDefault enableDamping dampingFactor={0.05} />
                </Suspense>
            </Canvas>
        </div>
    );
}
