export interface LandmarkData {
  name: string;
  visualSummary: string;
}

export interface SearchResult {
  description: string;
  sources: { title: string; uri: string }[];
}

export enum AppState {
  IDLE = 'IDLE',
  CAPTURING = 'CAPTURING',
  ANALYZING_IMAGE = 'ANALYZING_IMAGE',
  SEARCHING_INFO = 'SEARCHING_INFO',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  SHOWING_RESULT = 'SHOWING_RESULT',
  ERROR = 'ERROR'
}

export interface HistoryItem {
    id: string;
    image: string;
    name: string;
    timestamp: number;
}