
import React, { useState, useEffect, useRef } from 'react';

interface MusicPlayerProps {
  artist: string;
  genre: string;
}

const MusicPlayer: React.FC<MusicPlayerProps> = ({ artist, genre }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number>(null);

  // Procedural Audio Logic - Creates a simple lofi-style melodic pattern
  const playProceduralMusic = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const playNote = (freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.05, startTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Simple scale [C4, E4, G4, B4, D5]
    const scale = [261.63, 329.63, 392.00, 493.88, 587.33];
    let step = 0;

    intervalRef.current = window.setInterval(() => {
      const now = ctx.currentTime;
      if (step % 2 === 0) {
        const note = scale[Math.floor(Math.random() * scale.length)];
        playNote(note, now, 2);
      }
      // Add a subtle kick-like pulse
      if (step % 4 === 0) {
        playNote(50, now, 0.2);
      }
      step++;
    }, 1000);
  };

  const stopProceduralMusic = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const togglePlay = () => {
    if (!isPlaying) {
      playProceduralMusic();
    } else {
      stopProceduralMusic();
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    if (isPlaying) {
      const timer = setInterval(() => {
        setProgress(prev => (prev + 0.2) % 100);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isPlaying]);

  useEffect(() => {
    return () => stopProceduralMusic();
  }, []);

  return (
    <div className="w-full max-w-md mx-auto bg-black/90 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 p-6 shadow-2xl overflow-hidden relative pointer-events-auto">
      <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
        <div 
          className="h-full bg-white transition-all duration-1000 ease-linear" 
          style={{ width: `${progress}%` }} 
        />
      </div>

      <div className="flex items-center gap-5">
        <div className="relative">
          <div className={`w-14 h-14 rounded-2xl overflow-hidden shadow-2xl transition-all duration-700 ${isPlaying ? 'scale-110 rotate-3 border-2 border-white/20' : 'scale-100 opacity-60'}`}>
            <img 
              src={`https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=200&q=80`} 
              className="w-full h-full object-cover"
              alt="Album Art"
            />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-green-500 animate-pulse' : 'bg-white/20'}`} />
            <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.2em]">{isPlaying ? 'On Air' : 'Radio Off'} • {genre}</p>
          </div>
          <h4 className="text-white font-black text-sm truncate leading-none">{artist} - Mix</h4>
          <p className="text-white/30 text-[9px] mt-1.5 font-bold uppercase tracking-widest">HTU Student Radio</p>
        </div>

        <button 
          onClick={togglePlay}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-90 ${isPlaying ? 'bg-white text-black' : 'bg-white/10 text-white'}`}
        >
          {isPlaying ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>
          ) : (
            <svg className="w-5 h-5 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          )}
        </button>
      </div>

      {/* Visualizer */}
      <div className="flex items-end justify-between gap-1 h-8 mt-6 px-2">
        {[...Array(24)].map((_, i) => (
          <div 
            key={i} 
            className="w-1 bg-white rounded-full transition-all duration-300 ease-out" 
            style={{ 
              height: isPlaying ? `${20 + Math.random() * 80}%` : '4px',
              opacity: isPlaying ? (0.3 + Math.random() * 0.7) : 0.1
            }} 
          />
        ))}
      </div>
    </div>
  );
};

export default MusicPlayer;
