/**
 * Spatial Audio Service for AR Navigation
 * Provides 3D audio positioning based on device orientation and landmark locations
 */

import { generateAudioHistory } from './geminiService';

interface SpatialPosition {
  x: number;
  y: number;
  z: number;
}

interface AudioSource {
  source: AudioBufferSourceNode;
  panner: PannerNode;
}

export class SpatialAudioManager {
  private audioContext: AudioContext | null = null;
  private listener: AudioListener | null = null;
  private activeSources: Map<string, AudioSource> = new Map();

  constructor() {
    this.initialize();
  }

  private initialize() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 24000 
      });
      this.listener = this.audioContext.listener;

      // Set default listener orientation (facing north)
      if (this.listener.forwardX) {
        this.listener.forwardX.value = 0;
        this.listener.forwardY.value = 0;
        this.listener.forwardZ.value = -1;
        this.listener.upX.value = 0;
        this.listener.upY.value = 1;
        this.listener.upZ.value = 0;
      }
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
    }
  }

  async playAtPosition(
    id: string,
    audioDataBase64: string,
    position: SpatialPosition,
    options: {
      maxDistance?: number;
      rolloffFactor?: number;
      loop?: boolean;
    } = {}
  ): Promise<void> {
    if (!this.audioContext) {
      console.error('Audio context not initialized');
      return;
    }

    // Stop existing audio with same ID
    this.stop(id);

    try {
      // Decode audio
      const audioBuffer = await this.decodeAudio(audioDataBase64);

      // Create source
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.loop = options.loop || false;

      // Create panner for spatial audio
      const panner = this.audioContext.createPanner();
      panner.panningModel = 'HRTF'; // Head-Related Transfer Function
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = options.maxDistance || 10000;
      panner.rolloffFactor = options.rolloffFactor || 1;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 0;
      panner.coneOuterGain = 0;

      // Set position
      if (panner.positionX) {
        panner.positionX.value = position.x;
        panner.positionY.value = position.y;
        panner.positionZ.value = position.z;
      } else {
        // Fallback for older browsers
        panner.setPosition(position.x, position.y, position.z);
      }

      // Connect nodes
      source.connect(panner);
      panner.connect(this.audioContext.destination);

      // Store references
      this.activeSources.set(id, { source, panner });

      // Start playback
      source.start(0);

      return new Promise((resolve) => {
        source.onended = () => {
          this.stop(id);
          resolve();
        };
      });
    } catch (error) {
      console.error('Failed to play spatial audio:', error);
    }
  }

  async playNarration(
    id: string,
    text: string,
    position?: SpatialPosition
  ): Promise<void> {
    const audioData = await generateAudioHistory(text);
    if (!audioData) {
      console.error('Failed to generate audio narration');
      return;
    }

    if (position) {
      // Play as spatial audio
      await this.playAtPosition(id, audioData, position, {
        maxDistance: 50,
        rolloffFactor: 2
      });
    } else {
      // Play as regular audio (no spatial positioning)
      await this.playRegular(id, audioData);
    }
  }

  async playRegular(id: string, audioDataBase64: string): Promise<void> {
    if (!this.audioContext) return;

    this.stop(id);

    try {
      const audioBuffer = await this.decodeAudio(audioDataBase64);
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioContext.destination);

      // Store without panner
      this.activeSources.set(id, { 
        source, 
        panner: null as any 
      });

      source.start(0);

      return new Promise((resolve) => {
        source.onended = () => {
          this.stop(id);
          resolve();
        };
      });
    } catch (error) {
      console.error('Failed to play audio:', error);
    }
  }

  updateListenerOrientation(
    forwardX: number,
    forwardY: number,
    forwardZ: number,
    upX: number = 0,
    upY: number = 1,
    upZ: number = 0
  ): void {
    if (!this.listener) return;

    try {
      if (this.listener.forwardX) {
        this.listener.forwardX.value = forwardX;
        this.listener.forwardY.value = forwardY;
        this.listener.forwardZ.value = forwardZ;
        this.listener.upX.value = upX;
        this.listener.upY.value = upY;
        this.listener.upZ.value = upZ;
      } else {
        // Fallback for older browsers
        (this.listener as any).setOrientation(
          forwardX, forwardY, forwardZ,
          upX, upY, upZ
        );
      }
    } catch (error) {
      console.error('Failed to update listener orientation:', error);
    }
  }

  updateListenerPosition(x: number, y: number, z: number): void {
    if (!this.listener) return;

    try {
      if (this.listener.positionX) {
        this.listener.positionX.value = x;
        this.listener.positionY.value = y;
        this.listener.positionZ.value = z;
      } else {
        // Fallback
        (this.listener as any).setPosition(x, y, z);
      }
    } catch (error) {
      console.error('Failed to update listener position:', error);
    }
  }

  updateSourcePosition(id: string, position: SpatialPosition): void {
    const audioSource = this.activeSources.get(id);
    if (!audioSource?.panner) return;

    try {
      if (audioSource.panner.positionX) {
        audioSource.panner.positionX.value = position.x;
        audioSource.panner.positionY.value = position.y;
        audioSource.panner.positionZ.value = position.z;
      } else {
        audioSource.panner.setPosition(position.x, position.y, position.z);
      }
    } catch (error) {
      console.error('Failed to update source position:', error);
    }
  }

  stop(id: string): void {
    const audioSource = this.activeSources.get(id);
    if (audioSource) {
      try {
        audioSource.source.stop();
      } catch (e) {
        // Already stopped
      }
      this.activeSources.delete(id);
    }
  }

  stopAll(): void {
    for (const id of Array.from(this.activeSources.keys())) {
      this.stop(id);
    }
  }

  private async decodeAudio(audioDataBase64: string): Promise<AudioBuffer> {
    if (!this.audioContext) {
      throw new Error('Audio context not initialized');
    }

    // Convert base64 PCM to AudioBuffer
    const binary = atob(audioDataBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = this.audioContext.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }
    return buffer;
  }

  getActiveSourceIds(): string[] {
    return Array.from(this.activeSources.keys());
  }

  isPlaying(id: string): boolean {
    return this.activeSources.has(id);
  }

  async close(): Promise<void> {
    this.stopAll();
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
      this.listener = null;
    }
  }
}

// Singleton instance
let spatialAudioInstance: SpatialAudioManager | null = null;

export const getSpatialAudio = (): SpatialAudioManager => {
  if (!spatialAudioInstance) {
    spatialAudioInstance = new SpatialAudioManager();
  }
  return spatialAudioInstance;
};

export default SpatialAudioManager;
