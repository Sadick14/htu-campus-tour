
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { generateAudioHistory } from '../services/geminiService';
import InteriorView from './InteriorView';

interface HistoryOverlayProps {
  data: {
    name: string;
    history: string;
    didYouKnow?: string;
    interiorImage?: string;
  };
  onClose: () => void;
  onNarrationStateChange?: (isPlaying: boolean) => void;
}

const HistoryOverlay: React.FC<HistoryOverlayProps> = ({ data, onClose, onNarrationStateChange }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showInterior, setShowInterior] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Audio Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const startTimeRef = useRef<number>(0);
  const offsetRef = useRef<number>(0);
  const requestRef = useRef<number>(null);

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const updateProgress = useCallback(() => {
    if (isPlaying && audioCtxRef.current) {
      const elapsed = audioCtxRef.current.currentTime - startTimeRef.current + offsetRef.current;
      setCurrentTime(Math.min(elapsed, duration));
      if (elapsed >= duration) {
        handleAudioEnded();
      } else {
        requestRef.current = requestAnimationFrame(updateProgress);
      }
    }
  }, [isPlaying, duration]);

  useEffect(() => {
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(updateProgress);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  }, [isPlaying, updateProgress]);

  const handleAudioEnded = () => {
    setIsPlaying(false);
    onNarrationStateChange?.(false);
    offsetRef.current = 0;
    setCurrentTime(0);
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.onended = null;
      try {
        sourceNodeRef.current.stop();
      } catch (e) {}
      sourceNodeRef.current = null;
    }
  };

  const playAudio = async (fromOffset: number) => {
    if (!bufferRef.current) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    stopAudio();

    const source = audioCtxRef.current.createBufferSource();
    source.buffer = bufferRef.current;
    source.connect(audioCtxRef.current.destination);
    
    startTimeRef.current = audioCtxRef.current.currentTime;
    offsetRef.current = fromOffset;
    
    source.start(0, fromOffset);
    sourceNodeRef.current = source;
    setIsPlaying(true);
    onNarrationStateChange?.(true);
  };

  const togglePlayback = async () => {
    if (isPlaying) {
      if (audioCtxRef.current) {
        offsetRef.current += audioCtxRef.current.currentTime - startTimeRef.current;
      }
      stopAudio();
      setIsPlaying(false);
      onNarrationStateChange?.(false);
    } else {
      if (bufferRef.current) {
        playAudio(offsetRef.current);
      } else {
        setIsLoading(true);
        try {
          const audioData = await generateAudioHistory(data.history);
          if (audioData) {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            audioCtxRef.current = ctx;
            const binary = atob(audioData);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            const dataInt16 = new Int16Array(bytes.buffer);
            const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
            const channelData = buffer.getChannelData(0);
            for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
            
            bufferRef.current = buffer;
            setDuration(buffer.duration);
            playAudio(0);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setIsLoading(false);
        }
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newOffset = parseFloat(e.target.value);
    offsetRef.current = newOffset;
    setCurrentTime(newOffset);
    if (isPlaying) {
      playAudio(newOffset);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (showInterior && data.interiorImage) {
    return <InteriorView image={data.interiorImage} name={data.name} onClose={() => setShowInterior(false)} />;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full bg-white bottom-sheet animate-slide-up pb-12 uber-shadow max-h-[90vh] flex flex-col">
        <div className="w-full flex justify-center py-4 flex-shrink-0">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
        </div>

        <div className="px-6 overflow-y-auto custom-scrollbar flex-1 pb-6">
          <div className="flex justify-between items-start mb-8 sticky top-0 bg-white pt-2 pb-4 z-10 border-b border-gray-50">
            <div className="flex-1">
              <h2 className="text-3xl font-black text-black tracking-tighter leading-tight">{data.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Historical Destination</p>
              </div>
            </div>
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center text-3xl shadow-inner">
              🏛️
            </div>
          </div>

          <div className="space-y-8">
            <section className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
               <h3 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Detailed History</h3>
               <div className="text-gray-800 leading-relaxed text-base space-y-4">
                 {data.history.split('\n').map((para, i) => para.trim() && (
                   <p key={i}>{para}</p>
                 ))}
               </div>
            </section>

            {data.didYouKnow && (
              <section className="bg-black text-white rounded-2xl p-6 shadow-xl transform -rotate-1">
                <h3 className="text-[10px] font-black uppercase text-white/50 tracking-[0.2em] mb-2">Did You Know?</h3>
                <p className="text-lg font-bold italic tracking-tight">"{data.didYouKnow}"</p>
              </section>
            )}

            <div className="sticky bottom-0 bg-white pt-4 pb-2 z-10">
              <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-lg">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={togglePlayback}
                    disabled={isLoading}
                    className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center transition-all active:scale-90 disabled:bg-gray-200 shadow-xl"
                  >
                    {isLoading ? (
                      <div className="w-6 h-6 border-3 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : isPlaying ? (
                      <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M6 4h4v16H6zm8 0h4v16h-4z" />
                      </svg>
                    ) : (
                      <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                  </button>
                  <div className="flex-1">
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2">Listen to Guide</p>
                    <div className="flex justify-between text-[10px] font-bold text-black/40 mb-1">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                    <input 
                      type="range"
                      min="0"
                      max={duration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      disabled={!bufferRef.current}
                      className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-black"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 mt-6">
                {data.interiorImage && (
                  <button 
                    onClick={() => setShowInterior(true)}
                    className="group relative flex items-center justify-center gap-3 py-5 bg-black text-white rounded-2xl font-black text-sm uppercase tracking-widest overflow-hidden transition-all active:scale-95"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="text-xl">✨</span>
                    Explore 3D Interior
                  </button>
                )}
                <button 
                  onClick={onClose}
                  className="w-full py-5 border-2 border-gray-100 rounded-2xl font-black text-gray-400 text-sm uppercase tracking-widest active:bg-gray-50 transition-colors"
                >
                  Return to Campus Map
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryOverlay;
