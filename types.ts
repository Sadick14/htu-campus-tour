
export interface Landmark {
  id: string;
  name: string;
  history: string;
  location: { lat: number; lng: number };
  type: 'building' | 'artifact' | 'landmark';
  description: string;
  funFact?: string;
  previewImage?: string; // Image for map representation
  interiorImage?: string; // URL for 3D/Panoramic simulation
}

export interface TourStop {
  id: number;
  landmarkId: string;
  instruction: string;
  onTheWayId?: string;
}

export interface MusicOption {
  id: string;
  name: string;
  icon: string;
}
