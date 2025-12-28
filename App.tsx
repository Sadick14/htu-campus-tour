
import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { TOUR_FLOW, HTU_LANDMARKS, MUSIC_GENRES, ARTISTS_BY_GENRE } from './constants';
import CampusMap from './components/CampusMap';
import ARScanner from './components/ARScanner';
import MarkerScanner from './components/MarkerScanner';
import InteriorView from './components/InteriorView';
import MusicPlayer from './components/MusicPlayer';
import HistoryOverlay from './components/HistoryOverlay';
import VeoAnimator from './components/VeoAnimator';
import { Landmark, MusicOption } from './types';
import { generateAudioHistory } from './services/geminiService';
import { getSpatialAudio } from './services/spatialAudioService';
import { getGPSManager } from './services/gpsService';
import { useDeviceOrientation, orientationToVector } from './hooks/useDeviceOrientation';

// Lazy load Three.js components for better performance
const WebXRScanner = lazy(() => import('./components/WebXRScanner').then(m => ({ default: m.WebXRScanner })));
const Model3DViewer = lazy(() => import('./components/Model3DViewer').then(m => ({ default: m.Model3DViewer })));
const ARCompass = lazy(() => import('./components/ARCompass').then(m => ({ default: m.ARCompass })));

type AppPhase = 
  | 'welcome' 
  | 'music-genre' 
  | 'artist-selection' 
  | 'calm-intro' 
  | 'navigation'
  | 'gps-navigation'
  | 'arrival' 
  | 'ar-overview'
  | 'ar-webxr'
  | 'ar-3d-model'
  | 'qr-scanner'
  | 'interior-prompt' 
  | 'interior-vr' 
  | 'completion'
  | 'animate-building';

const App: React.FC = () => {
  console.log('🎯 App component rendering');
  
  const [phase, setPhase] = useState<AppPhase>('welcome');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selectedMusic, setSelectedMusic] = useState<MusicOption | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [distance, setDistance] = useState(150);
  const [isNarrating, setIsNarrating] = useState(false);
  const [selectedLandmark, setSelectedLandmark] = useState<(Landmark & { year: string }) | null>(null);
  const [approachingLandmarkId, setApproachingLandmarkId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);

  // New AR features
  const { orientation, permission, requestPermission } = useDeviceOrientation();
  const spatialAudio = useMemo(() => getSpatialAudio(), []);
  const gpsManager = useMemo(() => getGPSManager(), []);
  const [gpsNavData, setGpsNavData] = useState<any>(null);
  const [useGPSMode, setUseGPSMode] = useState(false);
  const [useWebXR, setUseWebXR] = useState(false);
  const [navigationMode, setNavigationMode] = useState<'gps' | 'simulated'>('simulated');
  const [arMode, setArMode] = useState<'webxr' | 'camera'>('camera');

  const currentStep = TOUR_FLOW[currentStepIndex];
  const targetLandmark = HTU_LANDMARKS[currentStep.landmarkId];

  // Check WebXR support
  useEffect(() => {
    if ('xr' in navigator) {
      (navigator as any).xr?.isSessionSupported('immersive-ar').then((supported: boolean) => {
        setUseWebXR(supported);
      });
    }
  }, []);

  // Update spatial audio listener based on device orientation
  useEffect(() => {
    if (permission.state === 'granted' && orientation.alpha !== null) {
      const { forward, up } = orientationToVector(orientation);
      spatialAudio.updateListenerOrientation(
        forward.x, forward.y, forward.z,
        up.x, up.y, up.z
      );
    }
  }, [orientation, permission.state, spatialAudio]);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        const has = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeySelection = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      setHasApiKey(true); 
      setPhase('animate-building');
    }
  };

  const playPCM = async (audioData: string) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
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
      return new Promise<void>(resolve => { source.onended = () => resolve(); source.start(); });
    } catch (e) {
      console.error(e);
    }
  };

  const narrate = useCallback(async (text: string, useSpatial = false, landmarkId?: string) => {
    setIsNarrating(true);
    
    if (useSpatial && landmarkId) {
      // Use spatial audio for landmark-specific narration
      const landmark = HTU_LANDMARKS[landmarkId];
      if (landmark) {
        const position = {
          x: (landmark.mapPos.x - 200) / 50,
          y: 0,
          z: (landmark.mapPos.y - 400) / 50
        };
        
        await spatialAudio.playNarration(`narration-${landmarkId}`, text, position);
      }
    } else {
      // Regular narration (no spatial positioning)
      const audio = await generateAudioHistory(text);
      if (audio) await playPCM(audio);
    }
    
    setIsNarrating(false);
  }, [spatialAudio]);

  useEffect(() => {
    if (phase === 'welcome') narrate("Welcome to HTU Go. Search a landmark or start a tour.");
    else if (phase === 'music-genre') narrate("Select your campus rhythm.");
    else if (phase === 'arrival') narrate(`Arrived at ${targetLandmark?.name}.`);
  }, [phase, narrate, targetLandmark?.name]);

  // GPS Navigation Mode
  useEffect(() => {
    if (phase === 'gps-navigation' && useGPSMode) {
      gpsManager.startTracking().then(() => {
        console.log('GPS tracking started');
        gpsManager.navigateTo(
          targetLandmark.id,
          targetLandmark.location,
          (navData) => {
            setGpsNavData(navData);
            setDistance(navData.distance);
            
            if (navData.arrivedAtDestination) {
              setPhase('arrival');
            }
          }
        );
      }).catch((error) => {
        console.error('GPS error:', error);
        alert('GPS unavailable. Switching to simulated navigation.');
        setUseGPSMode(false);
        setPhase('navigation');
      });

      return () => {
        gpsManager.stopNavigation(targetLandmark.id);
      };
    }
  }, [phase, useGPSMode, targetLandmark, gpsManager]);

  // Simulated navigation progress (for simulated mode only)
  useEffect(() => {
    if (phase !== 'navigation' || navigationMode !== 'simulated') return;
    const timer = setInterval(() => {
      setDistance(prev => {
        const next = Math.max(0, prev - 1.2); 
        if (next === 0) setPhase('arrival');
        const proximityThreshold = 25;
        let foundNearby = null;
        Object.values(HTU_LANDMARKS).forEach(l => {
          if (l.id !== targetLandmark.id && Math.abs(next - (l.mapPos.y / 5)) < proximityThreshold) {
            foundNearby = l.id;
          }
        });
        setApproachingLandmarkId(foundNearby);
        return next;
      });
    }, 200);
    return () => clearInterval(timer);
  }, [phase, navigationMode, targetLandmark.id]);

  useEffect(() => {
    if (approachingLandmarkId) {
      const landmark = HTU_LANDMARKS[approachingLandmarkId];
      narrate(`Spotted: ${landmark.name} is nearby.`, true, approachingLandmarkId);
    }
  }, [approachingLandmarkId, narrate]);

  const handleNextStep = () => {
    if (currentStepIndex < TOUR_FLOW.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      setDistance(150);
      setPhase('navigation');
    } else {
      setPhase('completion');
    }
  };

  const filteredLandmarks = useMemo(() => {
    const landmarks = Object.values(HTU_LANDMARKS);
    if (!searchQuery) return landmarks;
    return landmarks.filter(l => 
      l.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      l.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const handleStartFrom = (landmarkId: string) => {
    const index = TOUR_FLOW.findIndex(step => step.landmarkId === landmarkId);
    setCurrentStepIndex(index !== -1 ? index : 0);
    setPhase('music-genre');
  };

  return (
    <div className="relative min-h-screen w-full bg-[#fcfcfc] overflow-hidden flex flex-col font-sans">
      {/* PERSISTENT BACKGROUND LAYER (The Map) */}
      <div className="absolute inset-0 z-0">
        <CampusMap 
          currentDistance={distance} 
          totalDistance={150} 
          targetName={targetLandmark?.name || ''} 
          isNarrating={isNarrating}
          onBuildingClick={(b) => setSelectedLandmark(b)}
          approachingLandmarkId={approachingLandmarkId}
        />
      </div>

      {/* OVERLAY LAYERS */}
      
      {/* PHASE: WELCOME & DISCOVERY */}
      {phase === 'welcome' && (
        <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-xl flex flex-col animate-fade-in pointer-events-auto">
          <div className="p-8 pt-16 flex flex-col items-center text-center flex-shrink-0">
            <div className="w-20 h-20 bg-black rounded-3xl flex items-center justify-center mb-6 shadow-2xl rotate-3">
              <span className="text-3xl">🏛️</span>
            </div>
            <h1 className="text-black text-4xl font-black mb-2 tracking-tighter">HTU GO</h1>
            <p className="text-gray-500 font-medium text-sm">Campus Heritage Discovery</p>
          </div>

          <div className="px-6 mb-4 flex-shrink-0">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input 
                type="text" 
                placeholder="Search landmarks..." 
                className="block w-full pl-14 pr-6 py-5 bg-white/80 border-2 border-gray-100 rounded-[2rem] text-sm font-bold placeholder-gray-300 focus:outline-none focus:border-black transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-32 custom-scrollbar">
            {!searchQuery && (
              <button 
                onClick={() => hasApiKey ? setPhase('animate-building') : handleOpenKeySelection()}
                className="w-full mb-8 group p-6 bg-gradient-to-br from-black to-gray-800 rounded-[2.5rem] flex items-center justify-between text-white shadow-xl"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl">✨</span>
                  <div className="text-left">
                    <h3 className="font-black text-sm uppercase tracking-widest">Reanimate History</h3>
                    <p className="text-[10px] text-white/40 font-bold uppercase tracking-tighter">AI Cinematic Motion</p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">→</div>
              </button>
            )}

            <div className="flex items-center justify-between mb-6 px-2">
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Campus Hotspots</h2>
              <span className="text-[10px] font-black bg-gray-100/50 px-3 py-1 rounded-full text-gray-400">{filteredLandmarks.length} Total</span>
            </div>

            <div className="space-y-4">
              {filteredLandmarks.map(landmark => (
                <button 
                  key={landmark.id} 
                  onClick={() => handleStartFrom(landmark.id)}
                  className="w-full group relative flex items-center gap-5 p-5 bg-white/80 border border-gray-100 rounded-[2rem] hover:border-black hover:shadow-lg transition-all text-left"
                >
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 flex-shrink-0 shadow-inner">
                    <img src={landmark.previewImage} alt={landmark.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-black tracking-tight text-black truncate">{landmark.name}</h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">EST. {landmark.year}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">→</div>
                </button>
              ))}
            </div>
          </div>

          <div className="absolute bottom-10 left-0 right-0 px-8 flex flex-col gap-3 pointer-events-auto">
            {!searchQuery && (
              <>
                <button 
                  onClick={() => setPhase('qr-scanner')} 
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-black px-12 py-6 rounded-full shadow-2xl active:scale-95 transition-transform text-sm tracking-widest uppercase flex items-center justify-center gap-3"
                >
                  <span className="text-xl">📱</span>
                  Scan QR Code
                </button>
                <button 
                  onClick={() => setPhase('music-genre')} 
                  className="w-full bg-black text-white font-black px-12 py-6 rounded-full shadow-2xl active:scale-95 transition-transform text-sm tracking-widest uppercase"
                >
                  Launch Campus Tour
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* PHASE: MUSIC SELECTION */}
      {(phase === 'music-genre' || phase === 'artist-selection') && (
        <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-2xl p-8 flex flex-col animate-slide-up pointer-events-auto">
          <div className="pt-12 mb-12">
            <h2 className="text-4xl font-black tracking-tighter leading-none mb-2">
              {phase === 'music-genre' ? 'Select Rhythm' : 'Favorite Artist'}
            </h2>
            <p className="text-gray-400 text-sm font-medium">Soundtracking your heritage tour.</p>
          </div>
          
          <div className="flex-1 space-y-4 overflow-y-auto pb-12 custom-scrollbar">
            {phase === 'music-genre' ? (
              MUSIC_GENRES.map(g => (
                <button key={g.id} onClick={() => { setSelectedMusic(g); setPhase('artist-selection'); }} className="w-full p-8 bg-gray-50/50 border border-gray-100 rounded-[2.5rem] flex items-center justify-between hover:border-black transition-all">
                  <div className="flex items-center gap-6">
                    <span className="text-4xl">{g.icon}</span>
                    <span className="font-black text-2xl tracking-tight">{g.name}</span>
                  </div>
                  <span className="text-gray-200">→</span>
                </button>
              ))
            ) : (
              ARTISTS_BY_GENRE[selectedMusic?.id || 'lo-fi']?.map(artist => (
                <button key={artist} onClick={() => { setSelectedArtist(artist); setPhase('calm-intro'); }} className="w-full p-8 bg-gray-50/50 border border-gray-100 rounded-[2.5rem] text-left font-black text-xl hover:bg-black hover:text-white transition-all">
                  {artist}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* PHASE: CALM INTRO */}
      {phase === 'calm-intro' && (
        <div className="absolute inset-0 z-30 bg-black text-white flex flex-col items-center justify-center p-12 text-center animate-fade-in pointer-events-auto">
          <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-12 animate-pulse">
            <span className="text-4xl">🧘</span>
          </div>
          <h2 className="text-4xl font-black mb-6 tracking-tighter">Breathe In.</h2>
          <p className="text-white/40 max-w-xs mb-16 font-medium leading-relaxed">Put on your headphones. The tour starts now.</p>
          
          {/* Navigation Mode Selection */}
          <div className="w-full max-w-sm space-y-3">
            <button
              onClick={() => {
                setUseGPSMode(true);
                setTimeout(() => setPhase('gps-navigation'), 2000);
              }}
              className="w-full bg-green-500 text-white py-5 rounded-2xl font-black tracking-widest uppercase text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"
            >
              <span className="text-xl">🧭</span>
              GPS Navigation
            </button>
            <button
              onClick={() => {
                setUseGPSMode(false);
                setTimeout(() => setPhase('navigation'), 2000);
              }}
              className="w-full bg-white text-black py-5 rounded-2xl font-black tracking-widest uppercase text-xs shadow-xl active:scale-95 transition-all"
            >
              Simulated Tour
            </button>
          </div>
        </div>
      )}

      {/* PHASE: GPS NAVIGATION (AR Compass) */}
      {phase === 'gps-navigation' && navigationMode === 'gps' && (
        <div className="absolute inset-0 z-10">
          <Suspense fallback={
            <div className="absolute inset-0 bg-black flex items-center justify-center">
              <div className="text-white text-center">
                <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-sm font-bold">Loading AR Compass...</p>
              </div>
            </div>
          }>
            <ARCompass
              currentPosition={{ lat: 32.5, lon: 35.8 }}
              targetPosition={{ lat: targetLandmark.coords[1], lon: targetLandmark.coords[0] }}
              targetName={targetLandmark.name}
              onArrival={() => setPhase('arrival')}
            />
          </Suspense>
        </div>
      )}

      {/* PHASE: NAVIGATION (Active HUD - Simulated Mode) */}
      {(phase === 'navigation' || phase === 'arrival') && navigationMode === 'simulated' && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <header className="m-6 p-6 bg-black/90 backdrop-blur-xl text-white rounded-[2rem] shadow-2xl border border-white/10 animate-slide-down pointer-events-auto">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                 <p className="text-[10px] font-black tracking-[0.3em] uppercase opacity-60">HUD ACTIVE</p>
              </div>
              <span className="text-[10px] font-black bg-white/10 px-3 py-1.5 rounded-full uppercase tracking-widest">{Math.ceil(distance / 5)}m</span>
            </div>
            <h3 className="text-2xl font-black tracking-tighter leading-none truncate">{targetLandmark.name}</h3>
            {phase === 'navigation' && <p className="text-[10px] text-white/30 mt-2 font-bold uppercase tracking-widest">En Route</p>}
          </header>

          <div className="absolute top-1/2 left-4 -translate-y-1/2 flex flex-col gap-2 pointer-events-auto">
             <button onClick={() => setPhase('ar-overview')} className="w-14 h-14 bg-white/95 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-gray-100 active:scale-90 transition-transform">
                <span className="text-2xl">📷</span>
              </button>
              <button onClick={() => setPhase('animate-building')} className="w-14 h-14 bg-white/95 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-gray-100 active:scale-90 transition-transform">
                <span className="text-2xl">✨</span>
              </button>
          </div>

          <footer className="mt-auto p-8 pb-12 flex flex-col items-center gap-6 pointer-events-auto">
             {phase === 'arrival' && (
                <div className="w-full max-w-md bg-white p-8 rounded-[3rem] shadow-2xl border border-gray-50 flex flex-col gap-4 animate-slide-up">
                    <div className="flex items-center justify-between">
                       <div>
                          <h4 className="text-2xl font-black tracking-tighter">You've Arrived.</h4>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Destination Reached</p>
                       </div>
                       <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-xl">🏛️</div>
                    </div>
                    <div className="flex flex-col gap-2">
                       <button onClick={() => setSelectedLandmark(targetLandmark)} className="bg-black text-white py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest active:scale-95 transition-transform">View Heritage</button>
                       <div className="flex gap-2">
                          <button onClick={() => { setArMode('webxr'); setPhase('ar-webxr'); }} className="flex-1 bg-purple-600 text-white py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest active:scale-95 transition-transform">AR (WebXR)</button>
                          <button onClick={() => setPhase('ar-overview')} className="flex-1 bg-gray-100 text-black py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest active:scale-95 transition-transform">AR (Camera)</button>
                       </div>
                       <button onClick={() => setPhase('ar-3d-model')} className="bg-blue-600 text-white py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest active:scale-95 transition-transform">3D Model</button>
                    </div>
                </div>
             )}
             <MusicPlayer artist={selectedArtist || 'HTU Radio'} genre={selectedMusic?.name || 'Vibes'} />
          </footer>
        </div>
      )}

      {/* MODALS (Full-screen z-100+) */}
      {selectedLandmark && (
        <HistoryOverlay 
          data={{
            name: selectedLandmark.name,
            history: selectedLandmark.history,
            didYouKnow: selectedLandmark.funFact,
            interiorImage: selectedLandmark.interiorImage
          }}
          onClose={() => {
            setSelectedLandmark(null);
            if (phase === 'arrival') setPhase('interior-prompt');
          }}
        />
      )}

      {phase === 'animate-building' && <VeoAnimator onClose={() => setPhase('welcome')} />}

      {phase === 'qr-scanner' && (
        <MarkerScanner 
          onMarkerDetected={(landmarkId, landmark) => {
            setSelectedLandmark(landmark);
            setPhase('welcome');
            narrate(`Welcome to ${landmark.name}. Explore its history and secrets.`);
          }}
          onClose={() => setPhase('welcome')}
        />
      )}

      {phase === 'ar-overview' && (
        <ARScanner 
          onScanResult={() => setPhase('interior-prompt')} 
          onClose={() => setPhase('navigation')}
          targetLandmark={targetLandmark}
        />
      )}

      {phase === 'ar-webxr' && (
        <Suspense fallback={
          <div className="fixed inset-0 z-[120] bg-black flex items-center justify-center">
            <div className="text-white text-center">
              <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm font-bold">Loading WebXR AR...</p>
            </div>
          </div>
        }>
          <WebXRScanner
            targetBuilding={targetLandmark.name}
            onComplete={() => setPhase('interior-prompt')}
            onClose={() => setPhase('arrival')}
          />
        </Suspense>
      )}

      {phase === 'ar-3d-model' && (
        <div className="fixed inset-0 z-[120] bg-white">
          <header className="absolute top-0 left-0 right-0 z-10 p-6 flex justify-between items-center">
            <h2 className="text-2xl font-black tracking-tighter">{targetLandmark.name}</h2>
            <button onClick={() => setPhase('arrival')} className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center font-bold text-xl active:scale-90 transition-transform">✕</button>
          </header>
          <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-black border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-sm font-bold text-gray-600">Loading 3D Model...</p>
              </div>
            </div>
          }>
            <Model3DViewer buildingName={targetLandmark.name} />
          </Suspense>
        </div>
      )}

      {phase === 'interior-prompt' && (
        <div className="fixed inset-0 z-[120] bg-white flex flex-col p-12 justify-center items-center text-center">
          <div className="text-6xl mb-8">✨</div>
          <h2 className="text-4xl font-black tracking-tighter leading-none mb-6">Explore Interior</h2>
          <p className="text-gray-500 mb-12 max-w-xs">Step inside a 3D reconstruction of the landmark.</p>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button onClick={() => setPhase('interior-vr')} className="w-full bg-black text-white py-6 rounded-3xl font-black tracking-widest uppercase text-xs shadow-xl active:scale-95 transition-transform">STEP INSIDE</button>
            <button onClick={handleNextStep} className="w-full border border-gray-100 py-6 rounded-3xl font-black tracking-widest uppercase text-xs text-gray-400 active:bg-gray-50">SKIP</button>
          </div>
        </div>
      )}

      {phase === 'interior-vr' && (
        <InteriorView image={targetLandmark.interiorImage || ''} name={targetLandmark.name} onClose={handleNextStep} />
      )}

      {phase === 'completion' && (
        <div className="fixed inset-0 z-[200] bg-black text-white flex flex-col items-center justify-center p-12 text-center">
          <div className="text-6xl mb-12 animate-bounce">🎓</div>
          <h2 className="text-5xl font-black mb-6 tracking-tighter">HERITAGE UNLOCKED</h2>
          <p className="text-white/40 mb-16 max-w-sm">You have completed the historical tour of HTU.</p>
          <button onClick={() => { setCurrentStepIndex(0); setPhase('welcome'); }} className="w-full max-w-xs bg-white text-black font-black py-7 rounded-[2.5rem] tracking-widest text-xs uppercase shadow-2xl">RESTART TOUR</button>
        </div>
      )}
    </div>
  );
};

export default App;
