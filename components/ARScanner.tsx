
import React, { useRef, useState, useEffect } from 'react';
import { generateAudioHistory } from '../services/geminiService';
import { Landmark } from '../types';
import HistoryOverlay from './HistoryOverlay';

interface ARScannerProps {
  onScanResult: (result: any) => void;
  onClose: () => void;
  targetLandmark: Landmark & { year: string };
}

const ARScanner: React.FC<ARScannerProps> = ({ onScanResult, onClose, targetLandmark }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [identified, setIdentified] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch (e) {}
      audioSourceRef.current = null;
    }
  };

  useEffect(() => {
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' }, 
          audio: false 
        });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error(err);
      }
    }
    setupCamera();

    // Simulate scanning delay for immersion
    const timer = setTimeout(async () => {
      setIdentified(true);
      setIsScanning(false);
      
      // Short identification announcement to keep the AR experience snappy
      const announcement = `${targetLandmark.name} identified. Pointing you to history.`;
      const audioData = await generateAudioHistory(announcement);
      
      if (audioData) {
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
        source.start();
        audioSourceRef.current = source;
      }
    }, 3000);

    return () => {
      clearTimeout(timer);
      stopAudio();
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, [targetLandmark]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <video ref={videoRef} autoPlay playsInline className="flex-1 object-cover" />
      
      {/* Scanning UI */}
      {!identified && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="w-64 h-64 border-2 border-white/50 rounded-3xl relative overflow-hidden backdrop-blur-[1px]">
             <div className="absolute top-0 left-0 right-0 h-1 bg-white animate-[scan_2s_infinite]" />
          </div>
          <p className="mt-8 text-white text-xs font-black uppercase tracking-[0.4em] animate-pulse">Scanning...</p>
        </div>
      )}

      {/* AR Overlay - Initial Discovery */}
      {identified && !showHistory && (
        <div className="absolute inset-0 flex flex-col p-8 pointer-events-none">
          <div className="mt-auto bg-black/80 backdrop-blur-xl p-8 rounded-3xl border border-white/20 animate-slide-up pointer-events-auto shadow-2xl">
             <div className="flex justify-between items-start mb-6">
                <div>
                   <h2 className="text-white text-3xl font-black tracking-tighter leading-none">{targetLandmark.name}</h2>
                   <p className="text-white/40 text-xs mt-2 font-bold uppercase tracking-widest">Built: {targetLandmark.year}</p>
                </div>
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
                   <span className="text-xl">🏛️</span>
                </div>
             </div>
             
             <p className="text-white/70 text-sm leading-relaxed mb-8 line-clamp-2 italic">
               "{targetLandmark.description}"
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
                   onScanResult(targetLandmark);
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
      {showHistory && (
        <HistoryOverlay 
          data={{
            name: targetLandmark.name,
            history: targetLandmark.history,
            didYouKnow: targetLandmark.funFact,
            interiorImage: targetLandmark.interiorImage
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
