export enum TreeState {
  FORMED = 'FORMED',
  CHAOS = 'CHAOS'
}

export interface BlessingResponse {
  blessing: string;
}

export interface HandAnalysisResponse {
  state: 'OPEN' | 'CLOSED' | 'UNKNOWN';
}
