import React, { useRef, useEffect, useState } from 'react';
import jsQR from 'jsqr';
import { HTU_LANDMARKS } from '../constants';
import { Landmark } from '../types';

interface MarkerScannerProps {
  onMarkerDetected: (landmarkId: string, landmark: Landmark & { year: string }) => void;
  onClose: () => void;
}

const MarkerScanner: React.FC<MarkerScannerProps> = ({ onMarkerDetected, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [detectedMarker, setDetectedMarker] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let mounted = true;

    async function setupCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'environment', 
            width: { ideal: 1280 }, 
            height: { ideal: 720 } 
          }, 
          audio: false 
        });
        
        if (videoRef.current && mounted) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          startScanning();
        }
      } catch (err) {
        console.error("Camera access denied:", err);
        setErrorMessage('Camera access denied. Please enable camera permissions to scan QR codes.');
        setIsScanning(false);
      }
    }

    setupCamera();

    return () => {
      mounted = false;
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startScanning = () => {
    const scan = () => {
      if (!isScanning || !videoRef.current || !canvasRef.current) {
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (!ctx || video.readyState !== video.HAVE_ENOUGH_DATA) {
        animationFrameRef.current = requestAnimationFrame(scan);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && isScanning) {
        // QR code detected
        const data = code.data;
        console.log('QR Code detected:', data);
        
        // Check if it's a valid HTU landmark marker
        // Expected format: "htu://landmark/admin-block" or just "admin-block"
        let landmarkId: string | null = null;
        
        if (data.startsWith('htu://landmark/')) {
          landmarkId = data.replace('htu://landmark/', '');
        } else if (HTU_LANDMARKS[data]) {
          // Direct landmark ID
          landmarkId = data;
        }
        
        if (landmarkId && HTU_LANDMARKS[landmarkId]) {
          setIsScanning(false);
          setDetectedMarker(landmarkId);
          
          // Vibrate if supported
          if (navigator.vibrate) {
            navigator.vibrate(200);
          }
          
          // Delay for visual feedback
          setTimeout(() => {
            onMarkerDetected(landmarkId!, HTU_LANDMARKS[landmarkId!]);
          }, 500);
          
          return; // Stop scanning
        } else {
          // Invalid QR code
          setErrorMessage('This QR code is not a valid HTU landmark marker.');
          setTimeout(() => setErrorMessage(null), 2000);
        }
      }

      // Continue scanning
      animationFrameRef.current = requestAnimationFrame(scan);
    };

    scan();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="flex-1 object-cover"
      />
      <canvas 
        ref={canvasRef} 
        className="hidden" 
      />

      {/* Scanning Frame */}
      {isScanning && !detectedMarker && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {/* Semi-transparent overlay */}
          <div className="absolute inset-0 bg-black/40" />
          
          {/* Scanning window */}
          <div className="relative z-10 w-72 h-72 border-4 border-white rounded-3xl">
            {/* Corner markers */}
            <div className="absolute -top-1 -left-1 w-12 h-12 border-t-8 border-l-8 border-green-400 rounded-tl-3xl animate-pulse" />
            <div className="absolute -top-1 -right-1 w-12 h-12 border-t-8 border-r-8 border-green-400 rounded-tr-3xl animate-pulse" />
            <div className="absolute -bottom-1 -left-1 w-12 h-12 border-b-8 border-l-8 border-green-400 rounded-bl-3xl animate-pulse" />
            <div className="absolute -bottom-1 -right-1 w-12 h-12 border-b-8 border-r-8 border-green-400 rounded-br-3xl animate-pulse" />
            
            {/* Scanning line */}
            <div className="absolute inset-0 overflow-hidden rounded-3xl">
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-green-400 to-transparent animate-scan-vertical" />
            </div>
          </div>
        </div>
      )}

      {/* Detection Success */}
      {detectedMarker && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
          <div className="bg-green-500 w-32 h-32 rounded-full flex items-center justify-center animate-scale-in shadow-2xl">
            <svg className="w-20 h-20 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="absolute top-20 left-0 right-0 flex justify-center px-6 pointer-events-none">
          <div className="bg-red-500/90 backdrop-blur-xl text-white px-6 py-3 rounded-2xl text-sm font-bold shadow-2xl">
            {errorMessage}
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-8 text-center pointer-events-none">
        <div className="space-y-2">
          <div className="inline-block bg-white/10 backdrop-blur-xl rounded-2xl px-6 py-3 border border-white/20">
            <p className="text-white text-sm font-black uppercase tracking-wider">
              {isScanning && !detectedMarker 
                ? '📱 Point camera at HTU landmark QR code' 
                : detectedMarker 
                ? '✅ Landmark detected!' 
                : '⚠️ Camera access required'}
            </p>
          </div>
          {!errorMessage && isScanning && (
            <p className="text-white/60 text-xs font-medium">
              Align the QR code within the frame
            </p>
          )}
        </div>
      </div>

      {/* Back Button */}
      <button 
        onClick={onClose}
        className="absolute top-10 left-6 p-4 bg-black/40 backdrop-blur-xl rounded-full border border-white/20 text-white shadow-2xl active:scale-90 transition-transform z-50"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <style>{`
        @keyframes scan-vertical {
          0% { top: 0; opacity: 0; }
          50% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        
        @keyframes scale-in {
          0% { transform: scale(0); opacity: 0; }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); opacity: 1; }
        }
        
        .animate-scan-vertical {
          animation: scan-vertical 2s ease-in-out infinite;
        }
        
        .animate-scale-in {
          animation: scale-in 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default MarkerScanner;
