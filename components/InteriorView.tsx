
import React, { useEffect, useState, useRef } from 'react';
import { fetchAndCacheImage } from '../services/cacheService';

interface InteriorViewProps {
  image: string;
  name: string;
  onClose: () => void;
}

const InteriorView: React.FC<InteriorViewProps> = ({ image, name, onClose }) => {
  const [autoRotation, setAutoRotation] = useState(0);
  const [manualRotation, setManualRotation] = useState(0);
  const [displayImage, setDisplayImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Interactivity state
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startRotation = useRef(0);
  const lastX = useRef(0);
  const velocity = useRef(0);
  const requestRef = useRef<number>(null);

  // Smooth background automatic rotation effect
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isDragging.current) {
        setAutoRotation(prev => (prev + 0.05) % 360);
      }
    }, 16);
    return () => clearInterval(interval);
  }, []);

  // Inertia and physics loop
  useEffect(() => {
    const updateInertia = () => {
      if (!isDragging.current && Math.abs(velocity.current) > 0.1) {
        velocity.current *= 0.95; // Friction
        setManualRotation(prev => prev + velocity.current);
      }
      requestRef.current = requestAnimationFrame(updateInertia);
    };
    requestRef.current = requestAnimationFrame(updateInertia);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // Offline caching logic
  useEffect(() => {
    let isMounted = true;
    const loadImage = async () => {
      setLoading(true);
      try {
        const data = await fetchAndCacheImage(image);
        if (isMounted) setDisplayImage(data);
      } catch (err) {
        console.error("Failed to load interior image", err);
        if (isMounted) setDisplayImage(image);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadImage();
    return () => { isMounted = false; };
  }, [image]);

  const handleStart = (clientX: number) => {
    isDragging.current = true;
    startX.current = clientX;
    startRotation.current = manualRotation;
    lastX.current = clientX;
    velocity.current = 0;
  };

  const handleMove = (clientX: number) => {
    if (!isDragging.current) return;
    const delta = clientX - startX.current;
    // Sensibility multiplier
    const sens = 0.5;
    setManualRotation(startRotation.current + delta * sens);
    
    // Calculate velocity for inertia
    velocity.current = (clientX - lastX.current) * sens;
    lastX.current = clientX;
  };

  const handleEnd = () => {
    isDragging.current = false;
  };

  const totalRotation = autoRotation + manualRotation;

  return (
    <div 
      className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden touch-none"
      onMouseDown={(e) => handleStart(e.clientX)}
      onMouseMove={(e) => handleMove(e.clientX)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={(e) => handleStart(e.touches[0].clientX)}
      onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      onTouchEnd={handleEnd}
    >
      {/* Immersive Background with parallax-style panning */}
      {displayImage && (
        <div 
          className="absolute inset-0 scale-[2.5] transition-opacity duration-1000 ease-in-out pointer-events-none"
          style={{ 
            backgroundImage: `url(${displayImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            // Using 3D transform for better performance during panning
            transform: `scale(2.5) translate3d(${Math.sin(totalRotation * 0.01) * 10}px, 0, 0) rotateY(${totalRotation * 0.5}deg)`,
            opacity: loading ? 0 : 0.6
          }}
        />
      )}
      
      {/* UI Layers */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/90 pointer-events-none" />

      <header className="relative z-10 w-full p-8 flex justify-between items-start pointer-events-none">
        <div className="animate-[slide-down_0.5s_ease-out]">
          <h2 className="text-3xl font-black tracking-tighter text-white drop-shadow-lg uppercase">
            {name}
          </h2>
          <div className="flex items-center gap-2 mt-2">
            <p className="text-green-400 font-bold text-xs tracking-widest uppercase">
              3D Spatial View
            </p>
            {displayImage?.startsWith('data:image') && (
              <span className="bg-white/20 text-white text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">
                Cached Offline
              </span>
            )}
          </div>
        </div>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="p-4 bg-white/10 backdrop-blur-xl rounded-full border border-white/20 text-white active:scale-95 transition-transform pointer-events-auto shadow-2xl"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </header>

      <div className="relative z-10 flex-1 flex items-center justify-center pointer-events-none">
        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 border-4 border-white/10 border-t-white rounded-full animate-spin" />
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">
              Reconstructing Scene...
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Visual Guide Ring */}
            <div className="w-32 h-32 border border-white/10 rounded-full flex items-center justify-center animate-[pulse_4s_infinite]">
              <div className="w-24 h-24 border border-white/20 rounded-full flex items-center justify-center">
                 <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_20px_white]" />
              </div>
            </div>
            {/* Subtle floating navigation hint */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-20 opacity-30">
               <span className="text-white text-2xl animate-[bounce-left_2s_infinite]">←</span>
               <span className="text-white text-2xl animate-[bounce-right_2s_infinite]">→</span>
            </div>
          </div>
        )}
      </div>

      <footer className="relative z-10 w-full p-12 text-center animate-[slide-up_0.5s_ease-out] pointer-events-none">
         <div className="bg-white/5 backdrop-blur-2xl border border-white/10 text-white inline-flex items-center gap-3 px-8 py-4 rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-2xl">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-ping" />
            {loading ? 'Optimizing Experience...' : 'Swipe to Explore 360°'}
         </div>
         <p className="text-white/30 text-[9px] mt-4 font-bold uppercase tracking-widest">
            {name} History Discovery Mode
         </p>
      </footer>
      
      <style>{`
        @keyframes bounce-left {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-10px); }
        }
        @keyframes bounce-right {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(10px); }
        }
      `}</style>
    </div>
  );
};

export default InteriorView;
