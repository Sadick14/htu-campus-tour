/**
 * Custom hook for accessing device orientation data
 * Used for AR experiences and spatial audio
 */

import { useState, useEffect } from 'react';

interface Orientation {
  alpha: number | null; // Z-axis rotation (compass heading, 0-360)
  beta: number | null;  // X-axis rotation (front-to-back tilt, -180 to 180)
  gamma: number | null; // Y-axis rotation (left-to-right tilt, -90 to 90)
  absolute: boolean;    // Whether orientation is absolute or relative
}

interface OrientationPermissionState {
  state: 'granted' | 'denied' | 'prompt' | 'unsupported';
  requested: boolean;
}

export const useDeviceOrientation = (): {
  orientation: Orientation;
  permission: OrientationPermissionState;
  requestPermission: () => Promise<boolean>;
  isSupported: boolean;
} => {
  const [orientation, setOrientation] = useState<Orientation>({
    alpha: null,
    beta: null,
    gamma: null,
    absolute: false,
  });

  const [permission, setPermission] = useState<OrientationPermissionState>({
    state: 'prompt',
    requested: false,
  });

  const [isSupported] = useState(() => {
    return 'DeviceOrientationEvent' in window;
  });

  const requestPermission = async (): Promise<boolean> => {
    // Check if we need to request permission (iOS 13+)
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        const granted = permissionState === 'granted';
        
        setPermission({
          state: granted ? 'granted' : 'denied',
          requested: true,
        });

        return granted;
      } catch (error) {
        console.error('Failed to request orientation permission:', error);
        setPermission({
          state: 'denied',
          requested: true,
        });
        return false;
      }
    } else {
      // Permission not required on this platform
      setPermission({
        state: 'granted',
        requested: true,
      });
      return true;
    }
  };

  useEffect(() => {
    if (!isSupported) {
      setPermission({
        state: 'unsupported',
        requested: false,
      });
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      setOrientation({
        alpha: event.alpha,
        beta: event.beta,
        gamma: event.gamma,
        absolute: event.absolute,
      });
    };

    // Auto-request permission if not on iOS
    if (typeof (DeviceOrientationEvent as any).requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handleOrientation, true);
      setPermission({
        state: 'granted',
        requested: true,
      });
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [isSupported]);

  // Start listening after permission granted
  useEffect(() => {
    if (permission.state === 'granted' && isSupported) {
      const handleOrientation = (event: DeviceOrientationEvent) => {
        setOrientation({
          alpha: event.alpha,
          beta: event.beta,
          gamma: event.gamma,
          absolute: event.absolute,
        });
      };

      window.addEventListener('deviceorientation', handleOrientation, true);

      return () => {
        window.removeEventListener('deviceorientation', handleOrientation);
      };
    }
  }, [permission.state, isSupported]);

  return {
    orientation,
    permission,
    requestPermission,
    isSupported,
  };
};

/**
 * Convert device orientation to 3D direction vector
 * Useful for spatial audio and AR positioning
 */
export const orientationToVector = (orientation: Orientation): {
  forward: { x: number; y: number; z: number };
  up: { x: number; y: number; z: number };
} => {
  if (orientation.alpha === null || orientation.beta === null || orientation.gamma === null) {
    return {
      forward: { x: 0, y: 0, z: -1 },
      up: { x: 0, y: 1, z: 0 },
    };
  }

  // Convert to radians
  const alpha = (orientation.alpha * Math.PI) / 180;
  const beta = (orientation.beta * Math.PI) / 180;
  const gamma = (orientation.gamma * Math.PI) / 180;

  // Calculate forward vector
  const forwardX = Math.sin(alpha) * Math.cos(beta);
  const forwardY = Math.sin(beta);
  const forwardZ = -Math.cos(alpha) * Math.cos(beta);

  // Calculate up vector
  const upX = -Math.sin(alpha) * Math.sin(beta) * Math.sin(gamma) - Math.cos(alpha) * Math.cos(gamma);
  const upY = Math.cos(beta) * Math.sin(gamma);
  const upZ = Math.cos(alpha) * Math.sin(beta) * Math.sin(gamma) - Math.sin(alpha) * Math.cos(gamma);

  return {
    forward: { x: forwardX, y: forwardY, z: forwardZ },
    up: { x: upX, y: upY, z: upZ },
  };
};

/**
 * Get compass heading from device orientation
 * Returns degrees (0-360) where 0 is North
 */
export const getCompassHeading = (orientation: Orientation): number => {
  if (orientation.alpha === null) {
    return 0;
  }
  
  // iOS reports compass heading directly
  // Android may need adjustment based on screen orientation
  let heading = orientation.alpha;
  
  // Normalize to 0-360
  heading = (heading + 360) % 360;
  
  return heading;
};

export default useDeviceOrientation;
