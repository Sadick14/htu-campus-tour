/**
 * WebXR AR Scanner Component
 * Provides native AR experience using WebXR Device API
 * Simplified version for Phase 2
 */

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Text, Sphere, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface WebXRScannerProps {
  targetBuilding: string;
  onComplete: () => void;
  onClose: () => void;
}

// AR Marker Component
const ARMarker: React.FC<{ 
  position: [number, number, number];
  label: string;
  onClick: () => void;
}> = ({ position, label, onClick }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={position}>
      {/* Glowing sphere marker */}
      <Sphere 
        args={[0.1, 32, 32]}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial 
          color={hovered ? "#4ade80" : "#22c55e"}
          emissive={hovered ? "#4ade80" : "#22c55e"}
          emissiveIntensity={hovered ? 2 : 1}
        />
      </Sphere>

      {/* Label */}
      <Text
        position={[0, 0.2, 0]}
        fontSize={0.05}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.003}
        outlineColor="#000000"
      >
        {label}
      </Text>

      {/* Pulsing ring */}
      <mesh rotation-x={Math.PI / 2}>
        <ringGeometry args={[0.12, 0.15, 32]} />
        <meshBasicMaterial 
          color="#22c55e" 
          transparent 
          opacity={hovered ? 0.6 : 0.3}
        />
      </mesh>
    </group>
  );
};

export const WebXRScanner: React.FC<WebXRScannerProps> = ({ 
  targetBuilding,
  onComplete,
  onClose 
}) => {
  const [detected, setDetected] = useState(false);
  const [scanning, setScanning] = useState(true);

  const handleDetect = () => {
    setDetected(true);
    setScanning(false);
    setTimeout(() => onComplete(), 2000);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-6 flex justify-between items-center">
        <div>
          <h2 className="text-white text-2xl font-black tracking-tighter">WebXR AR Scanner</h2>
          <p className="text-white/60 text-sm font-bold mt-1">Looking for {targetBuilding}</p>
        </div>
        <button 
          onClick={onClose}
          className="w-12 h-12 bg-white/10 backdrop-blur-xl text-white rounded-2xl flex items-center justify-center font-bold text-xl active:scale-90 transition-transform"
        >
          ✕
        </button>
      </div>

      {/* 3D AR Scene */}
      <Canvas
        camera={{ position: [0, 1.6, 3], fov: 75 }}
        gl={{ alpha: true }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} />

        {/* AR Marker */}
        <ARMarker 
          position={[0, 1.5, -2]}
          label={targetBuilding}
          onClick={handleDetect}
        />

        {/* Ground plane reference */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial 
            color="#1a1a1a" 
            transparent 
            opacity={0.3}
            side={THREE.DoubleSide}
          />
        </mesh>

        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>

      {/* Status Overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col items-center gap-4">
        {scanning && (
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-white text-sm font-bold">Tap the marker to scan</p>
          </div>
        )}

        {detected && (
          <div className="bg-green-500 text-white px-8 py-4 rounded-full font-black text-sm flex items-center gap-2 animate-bounce">
            <span>✓</span>
            Building Detected!
          </div>
        )}
      </div>
    </div>
  );
};
