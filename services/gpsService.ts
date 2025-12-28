/**
 * GPS Navigation Service
 * Provides real-world navigation with distance, bearing, and arrival detection
 */

import { distance as haversineDistance } from 'haversine';

interface GPSCoordinate {
  lat: number;
  lng: number;
}

interface NavigationData {
  distance: number; // meters
  bearing: number; // degrees (0-360, 0 = North)
  arrivedAtDestination: boolean;
  accuracy: number; // meters
}

type NavigationCallback = (data: NavigationData) => void;

export class GPSNavigationManager {
  private watchId: number | null = null;
  private currentPosition: GeolocationPosition | null = null;
  private callbacks: Map<string, NavigationCallback> = new Map();
  private activeDestinations: Map<string, GPSCoordinate> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private arrivalThreshold: number = 10; // meters

  constructor(arrivalThreshold: number = 10) {
    this.arrivalThreshold = arrivalThreshold;
  }

  /**
   * Start tracking user's GPS position
   */
  async startTracking(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported by this device'));
        return;
      }

      // Get initial position
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.currentPosition = position;
          console.log('GPS initial position:', {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
          resolve();
        },
        (error) => {
          console.error('GPS error:', error);
          reject(new Error(`GPS error: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );

      // Start watching position
      this.watchId = navigator.geolocation.watchPosition(
        (position) => {
          this.currentPosition = position;
          this.updateAllNavigations();
        },
        (error) => {
          console.error('GPS watch error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        }
      );

      // Fallback update interval (in case watch doesn't trigger)
      this.updateInterval = setInterval(() => {
        this.updateAllNavigations();
      }, 1000);
    });
  }

  /**
   * Stop tracking GPS position
   */
  stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    
    this.callbacks.clear();
    this.activeDestinations.clear();
  }

  /**
   * Navigate to a destination with continuous updates
   */
  navigateTo(
    id: string,
    destination: GPSCoordinate,
    callback: NavigationCallback
  ): void {
    this.activeDestinations.set(id, destination);
    this.callbacks.set(id, callback);
    
    // Trigger immediate update
    this.updateNavigation(id);
  }

  /**
   * Stop navigating to a specific destination
   */
  stopNavigation(id: string): void {
    this.activeDestinations.delete(id);
    this.callbacks.delete(id);
  }

  /**
   * Get current GPS position
   */
  getCurrentPosition(): GPSCoordinate | null {
    if (!this.currentPosition) return null;
    
    return {
      lat: this.currentPosition.coords.latitude,
      lng: this.currentPosition.coords.longitude,
    };
  }

  /**
   * Get current position accuracy
   */
  getAccuracy(): number {
    return this.currentPosition?.coords.accuracy || 0;
  }

  /**
   * Calculate distance between two coordinates (in meters)
   */
  calculateDistance(from: GPSCoordinate, to: GPSCoordinate): number {
    return haversineDistance(from, to, { unit: 'meter' });
  }

  /**
   * Calculate bearing from current position to destination (0-360 degrees)
   */
  calculateBearing(from: GPSCoordinate, to: GPSCoordinate): number {
    const lat1 = this.toRadians(from.lat);
    const lat2 = this.toRadians(to.lat);
    const dLng = this.toRadians(to.lng - from.lng);

    const y = Math.sin(dLng) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

    const bearing = this.toDegrees(Math.atan2(y, x));
    return (bearing + 360) % 360; // Normalize to 0-360
  }

  /**
   * Check if destination is within arrival threshold
   */
  isAtDestination(destination: GPSCoordinate, threshold?: number): boolean {
    const current = this.getCurrentPosition();
    if (!current) return false;

    const distance = this.calculateDistance(current, destination);
    return distance <= (threshold || this.arrivalThreshold);
  }

  /**
   * Get navigation info for a specific destination
   */
  getNavigationInfo(destination: GPSCoordinate): NavigationData | null {
    const current = this.getCurrentPosition();
    if (!current) return null;

    const distance = this.calculateDistance(current, destination);
    const bearing = this.calculateBearing(current, destination);
    const arrivedAtDestination = distance <= this.arrivalThreshold;
    const accuracy = this.getAccuracy();

    return {
      distance,
      bearing,
      arrivedAtDestination,
      accuracy,
    };
  }

  /**
   * Update navigation for specific destination
   */
  private updateNavigation(id: string): void {
    const destination = this.activeDestinations.get(id);
    const callback = this.callbacks.get(id);
    
    if (!destination || !callback || !this.currentPosition) return;

    const navData = this.getNavigationInfo(destination);
    if (navData) {
      callback(navData);

      // Auto-stop navigation on arrival
      if (navData.arrivedAtDestination) {
        this.stopNavigation(id);
      }
    }
  }

  /**
   * Update all active navigations
   */
  private updateAllNavigations(): void {
    for (const id of this.activeDestinations.keys()) {
      this.updateNavigation(id);
    }
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  /**
   * Convert radians to degrees
   */
  private toDegrees(radians: number): number {
    return (radians * 180) / Math.PI;
  }

  /**
   * Request high accuracy mode (may drain battery faster)
   */
  setHighAccuracy(enabled: boolean): void {
    // This would require restarting the watch
    // For now, we always use high accuracy
    console.log('High accuracy mode:', enabled);
  }

  /**
   * Get detailed position info for debugging
   */
  getDebugInfo(): any {
    if (!this.currentPosition) return null;

    return {
      latitude: this.currentPosition.coords.latitude,
      longitude: this.currentPosition.coords.longitude,
      accuracy: this.currentPosition.coords.accuracy,
      altitude: this.currentPosition.coords.altitude,
      altitudeAccuracy: this.currentPosition.coords.altitudeAccuracy,
      heading: this.currentPosition.coords.heading,
      speed: this.currentPosition.coords.speed,
      timestamp: this.currentPosition.timestamp,
      activeDestinations: this.activeDestinations.size,
    };
  }
}

// Singleton instance
let gpsManagerInstance: GPSNavigationManager | null = null;

export const getGPSManager = (arrivalThreshold: number = 10): GPSNavigationManager => {
  if (!gpsManagerInstance) {
    gpsManagerInstance = new GPSNavigationManager(arrivalThreshold);
  }
  return gpsManagerInstance;
};

export default GPSNavigationManager;
