import React, { useRef, useState, useEffect } from 'react';
import { generateAudioHistory, identifyBuilding } from '../services/geminiService';
import { Landmark } from '../types';
import { HTU_LANDMARKS } from '../constants';
import HistoryOverlay from './HistoryOverlay';

interface ARScannerProps {
  onScanResult: (result: any) => void;
  onClose: () => void;
  targetLandmark: Landmark & { year: string };
}

const ARScanner: React.FC<ARScannerProps> = ({ onScanResult, onClose, targetLandmark }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [identified, setIdentified] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [recognizedLandmark, setRecognizedLandmark] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recognitionAttemptRef = useRef<number>(0);

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch (e) {}
      audioSourceRef.current = null;
    }
  };

  // Capture frame from video stream
  const captureFrame = (): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video.readyState !== video.HAVE_ENOUGH_DATA) return null;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return null;
    
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]; // Base64
  };

  const playPCM = async (audioData: string) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioCtxRef.current = audioCtx;
      const binary = atob(audioData);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const dataInt16 = new Int16Array(bytes.buffer);
      const buffer = audioCtx.createBuffer(1, dataInt16.length, 24000);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      audioSourceRef.current = source;
      return new Promise<void>(resolve => { source.onended = () => resolve(); source.start(); });
    } catch (e) {
      console.error('Audio playback error:', e);
    }
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    let mounted = true;

    async function setupCameraAndScan() {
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
          
          // Wait for camera to stabilize
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Start real-time recognition
          startRecognition();
        }
      } catch (err) {
        console.error('Camera access error:', err);
        setErrorMessage('Camera access denied. Please enable camera permissions.');
        setIsScanning(false);
      }
    }

    async function startRecognition() {
      if (!mounted) return;
      
      recognitionAttemptRef.current++;
      
      // Capture frame
      const frameData = captureFrame();
      if (!frameData) {
        console.error('Failed to capture frame');
        // Retry after delay
        setTimeout(() => startRecognition(), 1000);
        return;
      }
      
      setScanProgress(30);
      
      try {
        // Call Gemini Vision API
        const result = await identifyBuilding(frameData);
        
        if (!mounted) return;
        
        setScanProgress(70);
        
        console.log('Recognition result:', result);
        
        if (result.identified && result.confidence >= 85) {
          // Match with known landmarks
          const matchedLandmark = Object.values(HTU_LANDMARKS).find(
            l => l.name.toLowerCase().includes(result.name.toLowerCase()) ||
                 result.name.toLowerCase().includes(l.name.toLowerCase())
          );
          
          if (matchedLandmark) {
            setIdentified(true);
            setIsScanning(false);
            setScanProgress(100);
            
            // Enhance with AI-generated details
            const enrichedLandmark = {
              ...matchedLandmark,
              history: result.history || matchedLandmark.history,
              funFact: result.didYouKnow || matchedLandmark.funFact,
              confidence: result.confidence
            };
            
            setRecognizedLandmark(enrichedLandmark);
            
            // Play confirmation audio
            const announcement = `${enrichedLandmark.name} identified with ${result.confidence}% confidence.`;
            const audioData = await generateAudioHistory(announcement);
            if (audioData && mounted) {
              await playPCM(audioData);
            }
          } else {
            // Building recognized but not in database
            setErrorMessage(`Recognized "${result.name}" but it's not in our landmark database. Try scanning a known HTU building.`);
            setIsScanning(false);
          }
        } else {
          // Not recognized or low confidence
          if (recognitionAttemptRef.current < 3) {
            // Retry
            setScanProgress(0);
            setErrorMessage('Analyzing... Please hold steady.');
            setTimeout(() => startRecognition(), 1500);
          } else {
            setErrorMessage('Unable to identify landmark. Please ensure good lighting and point at an HTU building.');
            setIsScanning(false);
          }
        }
      } catch (error: any) {
        console.error('Identification failed:', error);
        if (error.message?.includes('Rate limit')) {
          setErrorMessage('Too many requests. Please wait a moment.');
        } else {
          setErrorMessage('Recognition failed. Please try again.');
        }
        setIsScanning(false);
      }
    }

    setupCameraAndScan();

    return () => {
      mounted = false;
      stopAudio();
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <video ref={videoRef} autoPlay playsInline className="flex-1 object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Scanning UI */}
      {isScanning && !identified && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="w-64 h-64 border-2 border-white/50 rounded-3xl relative overflow-hidden backdrop-blur-[1px]">
             <div 
               className="absolute top-0 left-0 right-0 h-1 bg-white transition-all duration-300"
               style={{ 
                 animation: 'scan 2s infinite',
                 opacity: scanProgress > 0 ? 1 : 0.5
               }}
             />
             {/* Progress indicator */}
             {scanProgress > 0 && (
               <div className="absolute bottom-0 left-0 right-0 h-1 bg-green-500 transition-all duration-300"
                    style={{ width: `${scanProgress}%` }}
               />
             )}
          </div>
          <p className="mt-8 text-white text-xs font-black uppercase tracking-[0.4em] animate-pulse">
            {scanProgress > 0 ? `Analyzing... ${scanProgress}%` : 'Scanning...'}
          </p>
          {errorMessage && !identified && (
            <p className="mt-4 text-yellow-400 text-xs font-bold max-w-xs text-center px-4">
              {errorMessage}
            </p>
          )}
        </div>
      )}

      {/* Error State */}
      {!isScanning && !identified && errorMessage && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl p-8">
          <div className="text-6xl mb-4">⚠️</div>
          <p className="text-white text-center text-sm mb-8">{errorMessage}</p>
          <button 
            onClick={onClose}
            className="bg-white text-black px-8 py-4 rounded-2xl font-black uppercase text-xs"
          >
            Try Again
          </button>
        </div>
      )}

      {/* AR Overlay - Initial Discovery */}
      {identified && recognizedLandmark && !showHistory && (
        <div className="absolute inset-0 flex flex-col p-8 pointer-events-none">
          <div className="mt-auto bg-black/80 backdrop-blur-xl p-8 rounded-3xl border border-white/20 animate-slide-up pointer-events-auto shadow-2xl">
             <div className="flex justify-between items-start mb-6">
                <div>
                   <h2 className="text-white text-3xl font-black tracking-tighter leading-none">{recognizedLandmark.name}</h2>
                   <p className="text-white/40 text-xs mt-2 font-bold uppercase tracking-widest">
                     Built: {recognizedLandmark.year} • {recognizedLandmark.confidence}% Match
                   </p>
                </div>
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
                   <span className="text-xl">🏛️</span>
                </div>
             </div>
             
             <p className="text-white/70 text-sm leading-relaxed mb-8 line-clamp-2 italic">
               "{recognizedLandmark.description}"
             </p>

             <div className="flex gap-3">
               <button 
                 onClick={() => {
                   stopAudio();
                   setShowHistory(true);
                 }}
                 className="flex-1 bg-white/10 hover:bg-white/20 text-white border border-white/10 py-5 rounded-2xl font-black tracking-widest uppercase text-[10px] transition-all active:scale-95 flex items-center justify-center gap-2"
               >
                 <span>📖</span> History
               </button>
               <button 
                 onClick={() => {
                   stopAudio();
                   onScanResult(recognizedLandmark);
                 }}
                 className="flex-[2] bg-white text-black py-5 rounded-2xl font-black tracking-widest uppercase text-[10px] shadow-xl transition-all active:scale-95"
               >
                 Discover Secrets
               </button>
             </div>
          </div>
        </div>
      )}

      {/* Detailed History View (Bottom Sheet) */}
      {showHistory && recognizedLandmark && (
        <HistoryOverlay 
          data={{
            name: recognizedLandmark.name,
            history: recognizedLandmark.history,
            didYouKnow: recognizedLandmark.funFact,
            interiorImage: recognizedLandmark.interiorImage
          }}
          onClose={() => setShowHistory(false)}
        />
      )}

      {/* Back Button */}
      {!showHistory && (
        <button 
          onClick={onClose}
          className="absolute top-10 left-6 p-4 bg-black/20 backdrop-blur-xl rounded-full border border-white/10 text-white shadow-2xl active:scale-90 transition-transform"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      <style>{`
        @keyframes scan {
          0% { transform: translateY(0); opacity: 0.5; }
          50% { transform: translateY(256px); opacity: 1; }
          100% { transform: translateY(0); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default ARScanner;