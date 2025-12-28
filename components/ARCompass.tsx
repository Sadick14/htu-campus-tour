/**
 * AR Compass Component
 * Provides visual directional guidance using GPS and device orientation
 */

import React, { useEffect, useState } from 'react';
import { useDeviceOrientation, getCompassHeading } from '../hooks/useDeviceOrientation';

interface ARCompassProps {
  targetBearing: number; // 0-360 degrees from North
  distance: number; // meters
  targetName: string;
  accuracy: number; // GPS accuracy in meters
  onArrival?: () => void;
}

const ARCompass: React.FC<ARCompassProps> = ({
  targetBearing,
  distance,
  targetName,
  accuracy,
  onArrival,
}) => {
  const { orientation, permission, requestPermission } = useDeviceOrientation();
  const [compassHeading, setCompassHeading] = useState(0);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [relativeBearing, setRelativeBearing] = useState(0);

  useEffect(() => {
    if (orientation.alpha !== null) {
      const heading = getCompassHeading(orientation);
      setCompassHeading(heading);
      
      // Calculate relative bearing (where to turn)
      let relative = targetBearing - heading;
      if (relative < 0) relative += 360;
      if (relative > 180) relative -= 360;
      
      setRelativeBearing(relative);
    }
  }, [orientation, targetBearing]);

  // Check for arrival
  useEffect(() => {
    if (distance <= 5 && onArrival) {
      onArrival();
    }
  }, [distance, onArrival]);

  const formatDistance = (meters: number): string => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  const getDirectionText = (): string => {
    const absBearing = Math.abs(relativeBearing);
    
    if (absBearing < 10) return 'Straight Ahead';
    if (absBearing < 45) return relativeBearing > 0 ? 'Slight Right' : 'Slight Left';
    if (absBearing < 90) return relativeBearing > 0 ? 'Turn Right' : 'Turn Left';
    if (absBearing < 135) return relativeBearing > 0 ? 'Sharp Right' : 'Sharp Left';
    return 'Behind You';
  };

  const getAccuracyColor = (): string => {
    if (accuracy <= 5) return 'text-green-400';
    if (accuracy <= 15) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getAccuracyText = (): string => {
    if (accuracy <= 5) return 'Excellent';
    if (accuracy <= 15) return 'Good';
    if (accuracy <= 30) return 'Fair';
    return 'Poor';
  };

  // Request permission if needed
  if (permission.state === 'prompt' && !permission.requested) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-8">
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 text-center max-w-md">
          <div className="text-6xl mb-4">🧭</div>
          <h2 className="text-white text-2xl font-black mb-4">Compass Required</h2>
          <p className="text-white/60 text-sm mb-8">
            To navigate with AR compass, we need access to your device's orientation sensors.
          </p>
          <button
            onClick={requestPermission}
            className="w-full bg-white text-black py-4 rounded-2xl font-black uppercase text-sm"
          >
            Enable Compass
          </button>
        </div>
      </div>
    );
  }

  // Permission denied
  if (permission.state === 'denied') {
    return (
      <div className="fixed top-20 left-0 right-0 mx-6 bg-red-500/90 backdrop-blur-xl rounded-2xl p-4 border border-red-400/50 z-50">
        <p className="text-white text-sm font-bold text-center">
          ⚠️ Compass access denied. Check your browser settings.
        </p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-start pt-20">
      {/* Main Compass */}
      <div className="relative pointer-events-auto">
        {/* Compass Ring */}
        <div className="relative w-64 h-64">
          {/* Background glow */}
          <div className="absolute inset-0 bg-green-500/20 rounded-full blur-3xl animate-pulse" />
          
          {/* Compass circle */}
          <div className="absolute inset-0 rounded-full bg-black/60 backdrop-blur-xl border-4 border-white/20 shadow-2xl">
            {/* Cardinal directions */}
            <div
              className="absolute inset-0 transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${-compassHeading}deg)` }}
            >
              {['N', 'E', 'S', 'W'].map((dir, i) => (
                <div
                  key={dir}
                  className="absolute text-white font-black text-xs"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: `translate(-50%, -50%) rotate(${i * 90}deg) translateY(-100px) rotate(${compassHeading}deg)`,
                  }}
                >
                  {dir}
                </div>
              ))}
            </div>

            {/* Target indicator arrow */}
            <div
              className="absolute inset-0 flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${relativeBearing}deg)` }}
            >
              <div className="absolute top-4">
                <svg
                  width="40"
                  height="60"
                  viewBox="0 0 40 60"
                  className="drop-shadow-2xl"
                >
                  <defs>
                    <linearGradient id="arrowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <filter id="glow">
                      <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path
                    d="M 20 5 L 30 25 L 20 20 L 10 25 Z"
                    fill="url(#arrowGradient)"
                    filter="url(#glow)"
                    stroke="white"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>

            {/* Center dot */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 bg-white rounded-full shadow-lg" />
            </div>
          </div>

          {/* Distance display (center) */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center mt-12">
              <div className="text-white text-4xl font-black tracking-tighter">
                {formatDistance(distance)}
              </div>
              <div className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">
                {getDirectionText()}
              </div>
            </div>
          </div>
        </div>

        {/* Target Info Below Compass */}
        <div className="mt-6 bg-black/80 backdrop-blur-xl rounded-2xl px-8 py-4 border border-white/20 shadow-2xl text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <h3 className="text-white font-black text-sm uppercase tracking-wider">
              {targetName}
            </h3>
          </div>
          
          <div className="flex items-center justify-center gap-4 text-xs">
            <div>
              <span className="text-white/40">Bearing:</span>
              <span className="text-white font-bold ml-1">{Math.round(targetBearing)}°</span>
            </div>
            <div className="w-px h-4 bg-white/20" />
            <div>
              <span className="text-white/40">GPS:</span>
              <span className={`${getAccuracyColor()} font-bold ml-1`}>
                {getAccuracyText()}
              </span>
            </div>
          </div>
        </div>

        {/* Close to destination indicator */}
        {distance <= 20 && (
          <div className="mt-4 bg-green-500/90 backdrop-blur-xl rounded-2xl px-6 py-3 border border-green-400/50 shadow-2xl text-center animate-bounce">
            <p className="text-white text-xs font-black uppercase tracking-wider">
              🎯 Almost There!
            </p>
          </div>
        )}

        {/* Very close - arrival indicator */}
        {distance <= 5 && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping" />
            <div className="absolute inset-0 bg-green-500/20 rounded-full animate-pulse" />
          </div>
        )}
      </div>

      {/* Calibration prompt */}
      {isCalibrating && (
        <div className="mt-8 bg-yellow-500/90 backdrop-blur-xl rounded-2xl px-6 py-3 border border-yellow-400/50 shadow-2xl text-center pointer-events-auto">
          <p className="text-black text-xs font-bold">
            Move your phone in a figure-8 motion to calibrate compass
          </p>
        </div>
      )}

      {/* Debug info (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 bg-black/80 backdrop-blur-xl rounded-xl px-4 py-2 border border-white/10 text-xs font-mono pointer-events-auto">
          <div className="text-white/60">
            <div>Heading: {Math.round(compassHeading)}°</div>
            <div>Target: {Math.round(targetBearing)}°</div>
            <div>Relative: {Math.round(relativeBearing)}°</div>
            <div>Accuracy: {accuracy.toFixed(1)}m</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ARCompass;
