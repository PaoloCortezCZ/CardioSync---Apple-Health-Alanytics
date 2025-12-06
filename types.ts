export interface HeartRateRecord {
  timestamp: string; // ISO string
  value: number; // BPM
  sourceName: string; // 'Apple Watch' | 'Casio DW-H5600' | 'Other'
}

export interface StepRecord {
  timestamp: string; // ISO string
  value: number; // Count
  sourceName: string;
}

export interface WeightRecord {
  timestamp: string; // ISO string
  value: number; // KG
  sourceName: string;
}

export interface EnergyRecord {
  timestamp: string; // ISO string
  value: number; // Kcal
  sourceName: string;
}

export interface DailyStat {
  date: string;
  min: number;
  max: number;
  avg: number;
  resting?: number;
  totalSteps?: number;
  totalEnergy?: number;
  avgWeight?: number;
}

export interface AnalysisResponse {
  summary: string;
  insights: string[];
  anomalies: string[];
  recommendations: string[];
}

export enum AppState {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
}

export type DataSource = 'Demo' | 'Apple Health' | 'File Import';