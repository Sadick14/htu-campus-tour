
import React, { useState, useRef } from 'react';
import { generateBuildingVideo } from '../services/geminiService';

interface VeoAnimatorProps {
  onClose: () => void;
}

const REASSURING_MESSAGES = [
  "Gathering historical blueprints...",
  "Simulating architectural lighting...",
  "Injecting campus vibrancy into frames...",
  "Rendering 3D heritage details...",
  "Finalizing cinematic sequence...",
  "Polishing the visual legacy..."
];

const VeoAnimator: React.FC<VeoAnimatorProps> = ({ onClose }) => {
  const [image, setImage] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnimation = async () => {
    if (!image) return;
    setIsGenerating(true);
    setError(null);
    
    // Cycle through messages
    let messageIndex = 0;
    const messageInterval = setInterval(() => {
      setStatus(REASSURING_MESSAGES[messageIndex % REASSURING_MESSAGES.length]);
      messageIndex++;
    }, 4000);

    try {
      const base64Data = image.split(',')[1];
      const url = await generateBuildingVideo(base64Data, (s) => setStatus(s));
      if (url) setVideoUrl(url);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        setError("API Key Error: Please re-select your key from the dialog.");
      } else {
        setError("Generation failed. Please check your connection and try again.");
      }
    } finally {
      clearInterval(messageInterval);
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black flex flex-col p-8 overflow-y-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-white text-3xl font-black tracking-tighter">HERITAGE ANIMATOR</h2>
          <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Powered by Veo 3.1</p>
        </div>
        <button onClick={onClose} className="p-4 bg-white/10 rounded-full text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </header>

      {!image && !videoUrl && (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-[9/16] max-w-sm border-2 border-dashed border-white/20 rounded-[3rem] flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-white/5 transition-colors group"
          >
            <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">📸</div>
            <p className="text-white/60 font-black uppercase tracking-widest text-xs">Upload Building Photo</p>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          <p className="text-white/20 text-[10px] mt-8 max-w-xs uppercase font-bold leading-relaxed">
            Select a clear photo of an HTU building to bring its history to life with AI cinematic motion.
          </p>
        </div>
      )}

      {image && !videoUrl && !isGenerating && (
        <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
          <div className="w-full aspect-[9/16] max-w-sm rounded-[3rem] overflow-hidden shadow-2xl relative mb-12">
            <img src={image} className="w-full h-full object-cover" alt="To be animated" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
          <div className="flex gap-4 w-full max-w-sm">
            <button 
              onClick={() => setImage(null)} 
              className="flex-1 border border-white/20 text-white/60 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest"
            >
              Reset
            </button>
            <button 
              onClick={startAnimation} 
              className="flex-[2] bg-white text-black py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl active:scale-95 transition-transform"
            >
              Animate Heritage
            </button>
          </div>
        </div>
      )}

      {isGenerating && (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-12 animate-fade-in">
          <div className="relative">
            <div className="w-32 h-32 border-4 border-white/10 border-t-white rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-2xl">🏛️</div>
          </div>
          <div>
            <h3 className="text-white text-xl font-black mb-2 uppercase tracking-tighter">Building History...</h3>
            <p className="text-white/40 font-bold text-[10px] uppercase tracking-[0.3em] animate-pulse">{status}</p>
          </div>
          <p className="text-white/20 text-[10px] max-w-[200px] uppercase font-bold leading-relaxed">
            Please hold. AI is reconstructing cinematic motion from your image. This can take up to 60 seconds.
          </p>
        </div>
      )}

      {videoUrl && (
        <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
          <div className="w-full aspect-[9/16] max-w-sm rounded-[3rem] overflow-hidden shadow-2xl relative bg-black mb-12 border border-white/10">
            <video 
              src={videoUrl} 
              autoPlay 
              loop 
              controls 
              className="w-full h-full object-cover" 
            />
          </div>
          <div className="flex flex-col gap-4 w-full max-w-sm">
            <button 
              onClick={() => { setVideoUrl(null); setImage(null); }} 
              className="w-full bg-white text-black py-6 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-transform"
            >
              Animate Another
            </button>
            <a 
              href={videoUrl} 
              download="HTU_History_Animation.mp4" 
              className="w-full border border-white/20 text-white/60 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest text-center"
            >
              Save to Device
            </a>
          </div>
        </div>
      )}

      {error && (
        <div className="fixed bottom-10 left-8 right-8 bg-red-500 text-white p-6 rounded-2xl animate-slide-up flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-tight">{error}</span>
          <button onClick={() => { setError(null); setIsGenerating(false); }} className="p-2">✕</button>
        </div>
      )}
    </div>
  );
};

export default VeoAnimator;
