# 🏛️ HTU Campus Tour - Phase 1 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        HTU CAMPUS TOUR APP                       │
│                         React + TypeScript                        │
└─────────────────────────────────────────────────────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │       App.tsx           │
                    │  (Main Controller)      │
                    └────────────┬────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
    ┌────▼────┐            ┌────▼────┐            ┌────▼────┐
    │ Welcome │            │  Tour   │            │   AR    │
    │  Phase  │            │  Phase  │            │  Phase  │
    └────┬────┘            └────┬────┘            └────┬────┘
         │                      │                      │
         │                      │                      │
    ┌────▼─────────────┐   ┌───▼───────────┐    ┌────▼──────────────┐
    │  QR Scanner      │   │  Navigation   │    │   ARScanner       │
    │  📱 NEW!         │   │  + Map        │    │   🎥 Enhanced!    │
    └──────────────────┘   └───────────────┘    └───────────────────┘
            │                                             │
            │                                             │
     ┌──────▼───────┐                            ┌───────▼────────┐
     │  jsQR        │                            │ Gemini Vision  │
     │  (Real-time  │                            │ API + Retry    │
     │   QR detect) │                            │ + Confidence   │
     └──────────────┘                            └────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│                      SERVICES LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────────┐ │
│  │ geminiService   │  │ spatialAudio     │  │ cacheService   │ │
│  │                 │  │ Service 🔊 NEW!  │  │                │ │
│  │ - Recognition   │  │                  │  │ - Offline      │ │
│  │ - TTS Audio     │  │ - 3D Positioning │  │ - Image Cache  │ │
│  │ - Veo Video     │  │ - Web Audio API  │  │                │ │
│  │ - Rate Limit ⚡  │  │ - HRTF Spatial   │  │                │ │
│  └─────────────────┘  └──────────────────┘  └────────────────┘ │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│                      HOOKS LAYER                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  useDeviceOrientation 📡 NEW!                             │  │
│  │                                                            │  │
│  │  - Real-time orientation tracking                         │  │
│  │  - iOS permission handling                                │  │
│  │  - Alpha/Beta/Gamma values                                │  │
│  │  - Vector conversion for spatial audio                    │  │
│  │  - Compass heading calculation                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│                    COMPONENTS LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ ARScanner    │  │ MarkerScanner│  │  CampusMap           │  │
│  │ 🎥 Enhanced  │  │ 📱 NEW!      │  │  (3D Visualization)  │  │
│  │              │  │              │  │                      │  │
│  │ - Live cam   │  │ - QR detect  │  │  - Landmarks         │  │
│  │ - AI Vision  │  │ - jsQR lib   │  │  - Progress path     │  │
│  │ - Progress   │  │ - Vibration  │  │  - Proximity alert   │  │
│  │ - Retry 3x   │  │ - Success UI │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ InteriorView │  │ VeoAnimator  │  │  HistoryOverlay      │  │
│  │ (360° VR)    │  │ (AI Video)   │  │  (Content Display)   │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────┐
│                     DATA FLOW - AR SCAN                          │
└─────────────────────────────────────────────────────────────────┘

    User Opens AR Scanner
            │
            ▼
    Camera Initializes (720p, rear camera)
            │
            ▼
    Capture Frame → Canvas → Base64
            │
            ▼
    ┌─────────────────────────────┐
    │  Gemini Vision API Call      │
    │  - Send image                │
    │  - Known landmarks context   │
    │  - Confidence threshold 85%  │
    └──────────────┬────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
    Recognized          Not Recognized
    (>85% conf)         (<85% conf)
        │                     │
        ▼                     ▼
    Match with          Retry Attempt
    HTU Database        (up to 3x)
        │                     │
        ▼                     │
    Play Audio          ◄─────┘
    Narration                 │
        │                     ▼
        ▼               Show Error
    Show Landmark       + Suggestions
    Details
        │
        ▼
    User Actions:
    - View History
    - Explore Interior
    - Continue Tour


┌─────────────────────────────────────────────────────────────────┐
│                   DATA FLOW - QR SCAN                            │
└─────────────────────────────────────────────────────────────────┘

    User Clicks "Scan QR Code"
            │
            ▼
    Camera Opens + Scanning Frame
            │
            ▼
    Continuous Frame Analysis (jsQR)
            │
            ▼
    ┌─────────────────────┐
    │  QR Code Detected?  │
    └──────┬──────────────┘
           │
    ┌──────┴──────┐
    │             │
   YES           NO
    │             │
    ▼             ▼
Parse Data    Continue
"htu://..."   Scanning
    │
    ▼
Validate Format
    │
    ▼
Match Landmark ID
    │
    ▼
Vibrate Device
    │
    ▼
Show Success Animation
    │
    ▼
Display Landmark Info
    │
    ▼
Play Welcome Narration


┌─────────────────────────────────────────────────────────────────┐
│                  SPATIAL AUDIO SYSTEM                            │
└─────────────────────────────────────────────────────────────────┘

    Device Orientation
    (Alpha, Beta, Gamma)
            │
            ▼
    orientationToVector()
            │
            ▼
    3D Direction Vector
    (Forward + Up)
            │
            ▼
    Update Audio Listener
    Orientation
            │
            ▼
    ┌─────────────────────────────┐
    │  Audio Panner Nodes          │
    │  - Each landmark = source    │
    │  - HRTF panning model        │
    │  - Distance attenuation      │
    │  - Inverse rolloff           │
    └──────────────┬───────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
    Landmark A            Landmark B
    Position (x,y,z)      Position (x,y,z)
        │                     │
        └──────────┬──────────┘
                   │
                   ▼
            User hears audio
            from landmark direction
            with distance-based volume


┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 1 FEATURES                              │
└─────────────────────────────────────────────────────────────────┘

✅ Real-Time Image Recognition
   - Gemini Vision API integration
   - Confidence scoring (0-100%)
   - Automatic retry (3 attempts)
   - Rate limiting (10/min)
   
✅ QR Code Marker Scanning
   - jsQR library integration
   - Real-time detection
   - HTU landmark format support
   - Haptic feedback
   
✅ Spatial Audio System
   - Web Audio API (HRTF)
   - 3D audio positioning
   - Distance-based attenuation
   - Multi-source management
   
✅ Device Orientation Tracking
   - Gyroscope/compass data
   - iOS permission handling
   - Vector conversion
   - Spatial audio integration
   
✅ Enhanced Error Handling
   - User-friendly messages
   - Retry mechanisms
   - Fallback behaviors
   - Console logging


┌─────────────────────────────────────────────────────────────────┐
│                    DEPENDENCIES                                  │
└─────────────────────────────────────────────────────────────────┘

Production:
  ├── react@19.2.3
  ├── react-dom@19.2.3
  ├── @google/genai@1.34.0
  ├── jsqr@1.4.0           ⬅️ NEW (QR detection)
  └── haversine@1.1.1      ⬅️ NEW (GPS calculations)

Development:
  ├── typescript@5.8.2
  ├── vite@6.2.0
  ├── @vitejs/plugin-react@5.0.0
  └── @types/node@22.14.0


┌─────────────────────────────────────────────────────────────────┐
│                  BROWSER SUPPORT                                 │
└─────────────────────────────────────────────────────────────────┘

iOS Safari:     14+  (Camera + Orientation)
Android Chrome: 90+  (Camera + Sensors)
Firefox:        88+  (Camera + Sensors)

Required APIs:
  - MediaDevices.getUserMedia (Camera)
  - DeviceOrientationEvent (Gyroscope)
  - Web Audio API (Spatial audio)
  - Canvas API (Frame capture)


┌─────────────────────────────────────────────────────────────────┐
│              NEXT: PHASE 2 FEATURES                              │
└─────────────────────────────────────────────────────────────────┘

🔜 WebXR Integration (Native AR)
🔜 Three.js 3D Models (Interactive buildings)
🔜 GPS Navigation (Real-world compass)
🔜 Performance Optimization (PWA, lazy loading)
🔜 Offline Mode (Service workers, caching)

```

**Phase 1 Complete! Ready for Campus Deployment! 🎉**
