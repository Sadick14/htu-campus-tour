# 🚀 Phase 2 Quick Start Guide

## Getting Started

### 1. Run the Development Server
```bash
npm run dev
```
The app will be available at: **http://localhost:3000**

### 2. Build for Production
```bash
npm run build
```
Output will be in the `dist/` directory.

---

## 🎮 Using Phase 2 Features

### GPS Navigation Mode

**How to Enable:**
1. Select a landmark from the welcome screen
2. Choose your music genre and artist
3. When prompted "Ready to Navigate?", tap **"Use GPS Navigation"**

**What Happens:**
- AR Compass appears with live direction and distance
- Real GPS coordinates track your position
- Compass updates every second
- Arrival notification at 15m proximity

**Requirements:**
- Device with GPS capability
- Location permissions granted
- Outdoor environment (best accuracy)
- HTTPS connection (production)

**Troubleshooting:**
- If GPS doesn't work, use "Simulated Tour" option
- Check browser permissions for location access
- Ensure you're testing outdoors with clear sky

---

### WebXR AR Scanner

**How to Access:**
1. Navigate to a landmark (GPS or simulated)
2. When you arrive, tap **"AR (WebXR)"**

**What Happens:**
- 3D scene loads with interactive marker
- Glowing green sphere represents the building
- Tap the marker to "detect" the building
- Success animation → Continue to interior view

**Controls:**
- **Drag:** Rotate camera view
- **Scroll/Pinch:** Zoom in/out
- **Right-drag:** Pan camera
- **Tap marker:** Detect building

**Notes:**
- Uses Three.js for 3D rendering
- Works on all devices (not native WebXR yet)
- Smooth 60fps animations
- Lazy-loaded for performance

---

### 3D Model Viewer

**How to Access:**
1. Arrive at a landmark
2. Tap **"3D Model"** button

**What Happens:**
- Interactive 3D building model loads
- Full orbit controls enabled
- Dynamic lighting reveals details
- Unique design for each landmark

**5 Building Models:**
1. 🔵 **Central Library** - Blue tower (6 floors)
2. 🟢 **King Abdullah Mosque** - Green dome
3. 🟠 **Engineering Building** - Orange modern (8 floors)
4. 🔴 **Hejaz Railway Station** - Red brick historic
5. 🟡 **Al-Hussein Amphitheater** - Yellow circular arena

**Controls:**
- **Left-drag:** Rotate around model
- **Scroll/Pinch:** Zoom in/out
- **Right-drag:** Pan camera position
- **Double-tap:** Reset camera view

---

### AR Compass Details

**Display Elements:**
- **Bearing:** Direction to target (e.g., "245° NW")
- **Distance:** How far away (e.g., "127m" or "1.2km")
- **Accuracy:** GPS signal quality (Good/Fair/Poor)
- **Animated Arrow:** Points toward destination
- **Compass Ring:** Rotates with bearing changes

**Accuracy Levels:**
- 🟢 **Good** (< 10m) - Excellent GPS signal
- 🟡 **Fair** (10-30m) - Moderate signal
- 🔴 **Poor** (> 30m) - Weak signal, consider simulated mode

---

## ⚙️ Configuration Options

### GPS Settings
Edit `services/gpsService.ts`:
```typescript
const ARRIVAL_THRESHOLD_METERS = 15;  // Adjust detection distance
const GPS_OPTIONS = {
  enableHighAccuracy: true,           // Use precise GPS
  timeout: 10000,                     // 10 second timeout
  maximumAge: 1000                    // Max cache age (1 second)
};
```

### 3D Model Settings
Edit `components/Model3DViewer.tsx`:
```typescript
const CAMERA_SETTINGS = {
  position: [8, 8, 8],  // Camera starting position
  fov: 50,              // Field of view
  near: 0.1,            // Near clipping plane
  far: 1000             // Far clipping plane
};
```

### Compass Accuracy Thresholds
Edit `components/ARCompass.tsx`:
```typescript
const ACCURACY_THRESHOLDS = {
  good: 10,    // meters
  fair: 30,    // meters
  poor: 50     // meters
};
```

---

## 🔧 Development Tips

### Testing GPS Without Moving
1. Use **"Simulated Tour"** option for timer-based navigation
2. Test bearing calculations by changing coordinates
3. Use browser dev tools to mock GPS position

### Debugging Three.js Issues
```javascript
// Add to component for debug info
console.log('Camera position:', camera.position);
console.log('Scene objects:', scene.children);
```

### Performance Profiling
1. Open browser DevTools → Performance tab
2. Record a session while navigating
3. Look for frame drops or long tasks
4. Check Network tab for lazy-loaded chunks

### PWA Testing
1. Build production: `npm run build`
2. Serve locally: `npx serve dist`
3. Open in browser → DevTools → Application → Service Workers
4. Check manifest and caching

---

## 📱 Device Compatibility

### Desktop Browsers
| Browser | GPS | WebXR | 3D Models | PWA |
|---------|-----|-------|-----------|-----|
| Chrome  | ✅  | ✅    | ✅        | ✅  |
| Firefox | ✅  | ✅    | ✅        | ✅  |
| Safari  | ✅  | ✅    | ✅        | ⚠️  |
| Edge    | ✅  | ✅    | ✅        | ✅  |

### Mobile Browsers
| Browser      | GPS | WebXR | 3D Models | PWA |
|--------------|-----|-------|-----------|-----|
| Chrome (Android) | ✅  | ✅    | ✅        | ✅  |
| Safari (iOS)     | ✅  | ✅    | ✅        | ⚠️  |
| Firefox (Android)| ✅  | ✅    | ✅        | ✅  |
| Samsung Internet | ✅  | ✅    | ✅        | ✅  |

**Legend:**
- ✅ Full support
- ⚠️ Partial support (PWA install works differently)
- ❌ Not supported

---

## 🐛 Common Issues

### "GPS not available"
**Cause:** Browser blocked location access or no GPS hardware  
**Solution:** 
1. Check browser permissions (🔒 icon in address bar)
2. Use HTTPS (required for geolocation)
3. Test outdoors with clear sky view
4. Fall back to simulated mode

### "WebXR scene not loading"
**Cause:** Three.js failed to initialize  
**Solution:**
1. Check console for errors
2. Ensure WebGL is supported: `chrome://gpu`
3. Update graphics drivers
4. Try different browser

### "3D model appears black"
**Cause:** Lighting not configured properly  
**Solution:**
1. Check `Model3DViewer.tsx` has lights
2. Verify `ambientLight` and `directionalLight` present
3. Ensure materials have proper colors

### "PWA not installing"
**Cause:** Manifest or service worker issue  
**Solution:**
1. Check DevTools → Application → Manifest
2. Verify service worker registered
3. Must be served over HTTPS
4. Check all required manifest fields

---

## 📊 Performance Benchmarks

### Target Metrics
- **First Contentful Paint:** < 1.5s
- **Time to Interactive:** < 3.5s
- **Largest Contentful Paint:** < 2.5s
- **Cumulative Layout Shift:** < 0.1
- **First Input Delay:** < 100ms

### Lazy Loading Impact
- **Initial Bundle:** ~500KB
- **Three.js Chunk:** ~300KB (loaded on demand)
- **Total Bundle:** ~800KB (gzipped)

### Cache Strategy
- **Precache:** HTML, JS, CSS, manifest
- **Runtime Cache:** API responses (24hr expiry)
- **Network First:** External APIs (Gemini)

---

## 🎓 Learning Resources

### Three.js
- [Official Docs](https://threejs.org/docs/)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/)
- [Three.js Journey](https://threejs-journey.com/)

### Geolocation API
- [MDN Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API)
- [W3C Spec](https://w3c.github.io/geolocation-api/)

### PWA
- [web.dev PWA Guide](https://web.dev/progressive-web-apps/)
- [Workbox Docs](https://developers.google.com/web/tools/workbox)

### WebXR
- [WebXR Device API](https://immersive-web.github.io/webxr/)
- [Mozilla XR Docs](https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API)

---

## 🚀 Quick Commands

```bash
# Development
npm run dev              # Start dev server

# Production
npm run build            # Build for production
npx serve dist           # Preview production build

# Testing
npm run build && npx serve dist  # Build + serve

# Debugging
npm run dev -- --debug   # Dev mode with verbose logs
```

---

## 📞 Support

### Check Documentation
- [`PHASE_2_SUMMARY.md`](PHASE_2_SUMMARY.md) - Technical details
- [`PHASE_2_VISUAL_GUIDE.md`](PHASE_2_VISUAL_GUIDE.md) - Visual walkthrough
- [`PHASE_2_COMPLETE.md`](PHASE_2_COMPLETE.md) - Completion report
- [`AR_IMPLEMENTATION_DOCS.md`](AR_IMPLEMENTATION_DOCS.md) - Full AR guide

### Debug Checklist
1. ✅ Check browser console for errors
2. ✅ Verify all permissions granted
3. ✅ Test in different browsers
4. ✅ Check network connection
5. ✅ Review service worker status
6. ✅ Inspect cache storage

---

**Happy AR Touring! 🏛️📱✨**
