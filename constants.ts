
import { TourStop, Landmark, MusicOption } from './types';

export const MUSIC_GENRES = [
  { id: 'hip-hop', name: 'Hip-Hop', icon: '🎤' },
  { id: 'afrobeats', name: 'Afrobeats', icon: '🔥' },
  { id: 'jazz', name: 'Jazz', icon: '🎷' },
  { id: 'classical', name: 'Classical', icon: '🎻' },
  { id: 'lo-fi', name: 'Lo-Fi', icon: '☕' }
];

export const ARTISTS_BY_GENRE: Record<string, string[]> = {
  'hip-hop': ['Sarkodie', 'M.anifest', 'Drake', 'Kendrick Lamar'],
  'afrobeats': ['Burna Boy', 'Wizkid', 'Stonebwoy', 'Shatta Wale'],
  'jazz': ['Miles Davis', 'John Coltrane', 'Hugh Masekela'],
  'classical': ['Mozart', 'Beethoven', 'Vivaldi'],
  'lo-fi': ['Lofi Girl', 'Chillhop Music', 'Idealism']
};

export const HTU_LANDMARKS: Record<string, Landmark & { year: string; mapPos: { x: number; y: number } }> = {
  'admin-block': {
    id: 'admin-block',
    name: 'Central Administration',
    year: '1968',
    type: 'building',
    location: { lat: 6.6085, lng: 0.4678 },
    mapPos: { x: 200, y: 700 },
    description: 'The nerve center of the university.',
    previewImage: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80',
    history: 'The Central Administration building stands as the historical anchor of Ho Technical University. Established in 1968 when the institution was a technical institute, this structure has evolved alongside the campus. It originally housed all administrative functions and served as the initial face of technical education in the Volta Region.',
    funFact: 'This building holds the official seals and archives of HTU since its inception.',
    interiorImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80'
  },
  'library': {
    id: 'library',
    name: 'University Library',
    year: '1985',
    type: 'building',
    location: { lat: 6.6087, lng: 0.4680 },
    mapPos: { x: 280, y: 550 },
    description: 'The repository of knowledge.',
    previewImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80',
    history: 'A quiet sanctuary for research and study, the library has undergone several technological upgrades to meet the digital age.',
    funFact: 'It contains over 50,000 physical volumes and access to millions of digital journals.'
  },
  'gm-afeti': {
    id: 'gm-afeti',
    name: 'G.M. Afeti Auditorium',
    year: '2005',
    type: 'building',
    location: { lat: 6.6083, lng: 0.4682 },
    mapPos: { x: 150, y: 400 },
    description: 'The main university auditorium.',
    previewImage: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
    history: 'Named in honor of Dr. George Afeti, the transformational leader who served as the first Principal of Ho Polytechnic, this auditorium is a testament to academic excellence.',
    funFact: 'It can seat over 1,500 people and is the largest indoor event space in the region.',
    interiorImage: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80'
  },
  'great-hall': {
    id: 'great-hall',
    name: 'The Great Hall',
    year: '1975',
    type: 'building',
    location: { lat: 6.6080, lng: 0.4685 },
    mapPos: { x: 320, y: 350 },
    description: 'Ceremonial and event hub.',
    previewImage: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
    history: 'The Great Hall has been the venue for every matriculation since the 70s.',
    funFact: 'The acoustics were modeled after traditional Ghanaian drumming courts.'
  },
  'eng-block': {
    id: 'eng-block',
    name: 'Faculty of Engineering',
    year: '1990',
    type: 'building',
    location: { lat: 6.6090, lng: 0.4690 },
    mapPos: { x: 200, y: 100 },
    description: 'The hub for technical innovation.',
    previewImage: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80',
    history: 'The Engineering Block represents the core mission of Ho Technical University: practical, hands-on technical training.',
    funFact: 'Some of the machinery in the mechanical lab was donated by the first international partners from Germany.',
    interiorImage: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80'
  }
};

export const TOUR_FLOW: TourStop[] = [
  { 
    id: 1, 
    landmarkId: 'admin-block', 
    instruction: 'Walk towards the Central Administration Building.',
  },
  { 
    id: 2, 
    landmarkId: 'gm-afeti', 
    instruction: 'Follow the path south towards the G.M. Afeti Auditorium.',
  },
  { 
    id: 3, 
    landmarkId: 'eng-block', 
    instruction: 'Head towards the Engineering Block at the north end.',
  }
];
