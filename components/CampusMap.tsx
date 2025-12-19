
import React, { useMemo, useRef, useEffect, useState } from 'react';
import { HTU_LANDMARKS } from '../constants';
import { Landmark } from '../types';

interface CampusMapProps {
  currentDistance: number;
  totalDistance: number;
  targetName: string;
  isNarrating?: boolean;
  onBuildingClick: (landmark: Landmark & { year: string }) => void;
  approachingLandmarkId?: string | null;
}

const CampusMap: React.FC<CampusMapProps> = ({ 
  currentDistance, 
  totalDistance, 
  targetName,
  isNarrating,
  onBuildingClick,
  approachingLandmarkId
}) => {
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(0);
  
  const progress = useMemo(() => {
    return Math.min(Math.max(1 - (currentDistance / totalDistance), 0), 1);
  }, [currentDistance, totalDistance]);

  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
    }
  }, []);

  const viewportY = progress * 60; 
  const buildings = useMemo(() => Object.values(HTU_LANDMARKS), []);

  return (
    <div className="relative w-full h-full bg-[#fcfcfc] overflow-hidden" style={{ perspective: '2000px' }}>
      {/* Radar Effect Layer */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(0,0,0,0.1)_100%)]" />
      </div>

      {/* 3D Content Container */}
      <div 
        className="absolute inset-0 transition-transform duration-[800ms] cubic-bezier(0.2, 1, 0.3, 1)"
        style={{ 
          transform: `rotateX(40deg) translateY(${viewportY}%) scale(1.1)`,
          transformStyle: 'preserve-3d',
          willChange: 'transform'
        }}
      >
        {/* Background Grid */}
        <div className="absolute inset-[-100%] z-0 pointer-events-none" style={{ 
          backgroundImage: 'linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)', 
          backgroundSize: '40px 40px',
        }} />

        {/* Navigation SVG */}
        <svg 
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10" 
          viewBox="0 0 400 800"
          preserveAspectRatio="none"
        >
          <path 
            ref={pathRef}
            d="M 200 700 Q 250 600 200 500 T 200 300 Q 150 200 200 100" 
            fill="none" 
            stroke="black" 
            strokeWidth="4" 
            strokeLinecap="round" 
            style={{ 
              strokeDasharray: pathLength,
              strokeDashoffset: pathLength * (1 - progress),
              transition: 'stroke-dashoffset 0.8s ease-out',
            }}
          />
        </svg>

        {/* Landmarks Container (Highest Z for clickability) */}
        <div className="absolute inset-0 z-30 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
          {buildings.map((b) => {
            const isTarget = b.name === targetName;
            const isApproaching = b.id === approachingLandmarkId;
            
            return (
              <div 
                key={b.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onBuildingClick(b);
                }}
                className="absolute flex flex-col items-center group cursor-pointer pointer-events-auto"
                style={{ 
                  left: `${b.mapPos.x}px`, 
                  top: `${b.mapPos.y}px`,
                  transform: 'translate3d(-50%, -50%, 0)',
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* 3D Building Miniature */}
                <div 
                  className={`relative w-24 h-32 rounded-2xl overflow-hidden border-2 transition-all duration-700 shadow-2xl
                    ${isTarget 
                      ? 'border-black ring-[12px] ring-black/5 scale-125 z-50 animate-[landmark-pulse_3s_infinite]' 
                      : isApproaching 
                      ? 'border-cyan-500 ring-[8px] ring-cyan-500/10 scale-110 animate-[landmark-glow_2s_infinite]' 
                      : 'border-white opacity-40 group-hover:opacity-100 group-hover:scale-110'}`}
                  style={{ 
                    transform: `translateZ(${isTarget ? '50px' : '20px'})`,
                    transformStyle: 'preserve-3d'
                  }}
                >
                  <div 
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${b.previewImage || ''})` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  </div>
                </div>
                
                {/* Floating Label */}
                <div 
                  className={`mt-6 px-4 py-2 bg-white/95 backdrop-blur-xl rounded-2xl border shadow-xl whitespace-nowrap transition-all duration-500 
                    ${isTarget ? 'scale-110 border-black' : 'scale-75 opacity-20'}`}
                  style={{ transform: 'translateZ(80px)' }}
                >
                  <p className="text-[9px] font-black uppercase tracking-widest">
                    {b.name}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* User Beacon */}
        <div 
          className="absolute z-50 pointer-events-none"
          style={{ 
            left: '200px', 
            top: '700px',
            transform: `translate3d(-50%, calc(-${progress * 600}px), 40px)`,
            transition: 'transform 0.8s cubic-bezier(0.2, 1, 0.3, 1)',
          }}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute w-24 h-24 bg-black/5 rounded-full animate-[ping_3s_infinite]" />
            <div className="w-8 h-8 bg-black rounded-full border-[3px] border-white shadow-2xl" />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes landmark-pulse {
          0%, 100% { 
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            transform: translateZ(50px) scale(1.25);
          }
          50% { 
            box-shadow: 0 0 30px 10px rgba(0, 0, 0, 0.1);
            transform: translateZ(55px) scale(1.28);
          }
        }
        @keyframes landmark-glow {
          0%, 100% { 
            box-shadow: 0 0 10px 0px rgba(6, 182, 212, 0.3);
            filter: brightness(1);
          }
          50% { 
            box-shadow: 0 0 25px 5px rgba(6, 182, 212, 0.5);
            filter: brightness(1.2);
          }
        }
      `}</style>
    </div>
  );
};

export default CampusMap;
