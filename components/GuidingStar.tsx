
import React from 'react';

interface GuidingStarProps {
  size?: 'sm' | 'lg';
  active?: boolean;
}

const GuidingStar: React.FC<GuidingStarProps> = ({ size = 'lg', active = true }) => {
  const dimensions = size === 'lg' ? 'w-32 h-32' : 'w-16 h-16';
  
  return (
    <div className={`relative ${dimensions} flex items-center justify-center`}>
      {/* Outer Glow */}
      <div className={`absolute inset-0 bg-green-500/20 rounded-full blur-2xl transition-opacity duration-1000 ${active ? 'opacity-100 pulse-glow' : 'opacity-0'}`} />
      
      {/* 3D Star Construct */}
      <div className={`star-3d relative w-full h-full flex items-center justify-center ${!active ? 'grayscale' : ''}`}>
        {/* Main Vertical Axis */}
        <div className="absolute w-1 h-full bg-gradient-to-b from-transparent via-green-400 to-transparent" />
        {/* Main Horizontal Axis */}
        <div className="absolute h-1 w-full bg-gradient-to-r from-transparent via-green-400 to-transparent" />
        
        {/* Central Core */}
        <div className="w-8 h-8 bg-white rounded-full shadow-[0_0_20px_#22c55e] z-10" />
        
        {/* Diagonal Beams */}
        <div className="absolute w-1 h-full bg-gradient-to-b from-transparent via-green-300 to-transparent rotate-45" />
        <div className="absolute w-1 h-full bg-gradient-to-b from-transparent via-green-300 to-transparent -rotate-45" />
      </div>
    </div>
  );
};

export default GuidingStar;
