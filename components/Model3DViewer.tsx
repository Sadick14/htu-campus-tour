/**
 * 3D Model Viewer Component
 * Displays interactive 3D models of campus buildings
 */

import React, { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Html, useProgress, PerspectiveCamera } from '@react-three/drei';
import { Landmark } from '../types';

interface Model3DViewerProps {
  landmark: Landmark & { year: string };
  onClose: () => void;
}

// Loading fallback
const Loader: React.FC = () => {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center gap-4 bg-black/80 backdrop-blur-xl p-8 rounded-3xl border border-white/20">
        <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />
        <div className="text-white text-sm font-bold">
          Loading 3D Model... {progress.toFixed(0)}%
        </div>
      </div>
    </Html>
  );
};

// Placeholder 3D Building Model
const BuildingModel: React.FC<{ 
  landmarkId: string;
  color: string;
}> = ({ landmarkId, color }) => {
  const [hovered, setHovered] = useState(false);

  // Simple procedural building based on landmark
  const getGeometry = () => {
    switch (landmarkId) {
      case 'admin-block':
        return { width: 2, height: 3, depth: 2 };
      case 'library':
        return { width: 2.5, height: 2.5, depth: 1.5 };
      case 'gm-afeti':
        return { width: 3, height: 2, depth: 3 };
      case 'great-hall':
        return { width: 2, height: 2.5, depth: 2 };
      case 'eng-block':
        return { width: 2, height: 4, depth: 1.5 };
      default:
        return { width: 2, height: 3, depth: 2 };
    }
  };

  const { width, height, depth } = getGeometry();

  return (
    <group>
      {/* Main building */}
      <mesh
        position={[0, height / 2, 0]}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial
          color={hovered ? '#ffffff' : color}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* Roof */}
      <mesh position={[0, height + 0.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[width * 0.7, 0.5, 4]} />
        <meshStandardMaterial color="#8b4513" roughness={0.8} />
      </mesh>

      {/* Base/Foundation */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[width + 0.2, 0.2, depth + 0.2]} />
        <meshStandardMaterial color="#4a5568" roughness={0.9} />
      </mesh>

      {/* Windows (procedural) */}
      {Array.from({ length: Math.floor(height) }).map((_, floor) => (
        <React.Fragment key={floor}>
          {Array.from({ length: 3 }).map((_, col) => (
            <mesh
              key={`${floor}-${col}`}
              position={[
                (col - 1) * (width / 4),
                floor + 0.5,
                depth / 2 + 0.01,
              ]}
            >
              <boxGeometry args={[0.2, 0.3, 0.02]} />
              <meshStandardMaterial
                color={hovered ? '#00ffff' : '#1a1a2e'}
                emissive={hovered ? '#00ffff' : '#1a1a2e'}
                emissiveIntensity={0.5}
              />
            </mesh>
          ))}
        </React.Fragment>
      ))}

      {/* Ground plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.1, 0]}
        receiveShadow
      >
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#2d3748" roughness={1} />
      </mesh>
    </group>
  );
};

// Scene Component
const Scene: React.FC<{ landmark: Landmark & { year: string } }> = ({ landmark }) => {
  // Color based on landmark type
  const getColor = () => {
    switch (landmark.id) {
      case 'admin-block':
        return '#dc2626'; // red
      case 'library':
        return '#2563eb'; // blue
      case 'gm-afeti':
        return '#7c3aed'; // purple
      case 'great-hall':
        return '#059669'; // green
      case 'eng-block':
        return '#ea580c'; // orange
      default:
        return '#6b7280'; // gray
    }
  };

  return (
    <>
      <PerspectiveCamera makeDefault position={[5, 3, 5]} fov={50} />
      
      <ambientLight intensity={0.4} />
      <spotLight
        position={[10, 15, 10]}
        angle={0.3}
        penumbra={1}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <spotLight position={[-10, 10, -10]} angle={0.3} penumbra={1} intensity={0.5} />
      
      <Suspense fallback={<Loader />}>
        <BuildingModel landmarkId={landmark.id} color={getColor()} />
        <Environment preset="sunset" />
      </Suspense>

      <OrbitControls
        enableZoom={true}
        enablePan={false}
        minDistance={3}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2}
        minPolarAngle={0}
        target={[0, 1.5, 0]}
      />
    </>
  );
};

const Model3DViewer: React.FC<Model3DViewerProps> = ({ landmark, onClose }) => {
  const [showInfo, setShowInfo] = useState(true);

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-gray-900 to-black">
      {/* Three.js Canvas */}
      <Canvas shadows>
        <Scene landmark={landmark} />
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h2 className="text-white text-2xl font-black tracking-tight">{landmark.name}</h2>
            <p className="text-white/60 text-xs mt-1 font-bold uppercase tracking-wider">
              3D Interactive Model • Est. {landmark.year}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 bg-white/10 backdrop-blur-xl rounded-full text-white border border-white/10 active:scale-90 transition-transform"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Info Panel */}
      {showInfo && (
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 to-transparent">
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-white text-sm font-black uppercase tracking-wider">
                3D Controls
              </h3>
              <button
                onClick={() => setShowInfo(false)}
                className="text-white/60 hover:text-white text-xs font-medium"
              >
                Hide
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl mb-2">🖱️</div>
                <p className="text-white/80 text-xs font-medium">Drag to Rotate</p>
              </div>
              <div>
                <div className="text-2xl mb-2">🔍</div>
                <p className="text-white/80 text-xs font-medium">Pinch to Zoom</p>
              </div>
              <div>
                <div className="text-2xl mb-2">👆</div>
                <p className="text-white/80 text-xs font-medium">Tap to Highlight</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10">
              <p className="text-white/60 text-xs italic">
                ℹ️ Note: This is a procedural placeholder. Real 3D models can be added by placing .glb files in /public/models/
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Show Info Button (when hidden) */}
      {!showInfo && (
        <button
          onClick={() => setShowInfo(true)}
          className="absolute bottom-6 right-6 p-4 bg-white/10 backdrop-blur-xl rounded-full text-white border border-white/10 active:scale-90 transition-transform"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default Model3DViewer;
