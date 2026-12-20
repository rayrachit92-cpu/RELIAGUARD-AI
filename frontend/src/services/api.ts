export interface EngineItem {
  engine_id: number;
  total_cycles: number;
  sensor_count: number;
  ground_truth_rul: number | null;
  has_ground_truth: boolean;
  min_cycle_required: number;
  valid_for_analysis: boolean;
}

export interface SensorMetadataItem {
  name: string;
  unit: string;
  nominal: number;
  desc: string;
}

export interface EngineHistoryResponse {
  engine_id: number;
  split: string;
  total_cycles: number;
  cycles: number[];
  ground_truth_rul: number | null;
  raw_sensors: Record<string, number[]>;
  scaled_sensors: Record<string, number[]>;
  sensor_metadata: Record<string, SensorMetadataItem>;
}

export interface PredictionInterval {
  lower: number;
  upper: number;
  width: number;
  target_coverage?: number;
  calibrated?: boolean;
  quantile?: number;
}

export interface PredictionResult {
  model: string;
  predicted_rul: number;
  uncertainty: number;
  mc_passes: number[];
  conformal_interval: PredictionInterval;
}

export interface ComponentScore {
  missing: number;
  noise: number;
  cross_consistency: number;
  stuck_at: number;
  drift: number;
  composite: number;
}

export interface IntegrityResult {
  overall_score: number;
  overall_percentage: number;
  sensor_scores: Record<string, number>;
  sensor_statuses: Record<string, 'HEALTHY' | 'WARNING' | 'FAULT'>;
  critical_sensor_faults: string[];
  has_critical_sensor_fault: boolean;
  healthy_sensor_count: number;
  warning_sensor_count: number;
  fault_sensor_count: number;
  component_scores: Record<string, ComponentScore>;
  fault_flags: string[];
  is_healthy: boolean;
}

export interface GateResult {
  decision: 'ESTIMATE' | 'INSPECT' | 'ABSTAIN';
  color: 'green' | 'amber' | 'red';
  badge: string;
  rul_released: number | null;
  raw_rul_withheld?: number | null;
  prediction_interval_released: PredictionInterval | null;
  integrity_score: number;
  thresholds: {
    tau_l: number;
    tau_h: number;
    w_max: number;
    r_crit: number;
  };
  reasons: string[];
  triggered_conditions: string[];
  action_recommendation: string;
}

export interface AnalysisResponse {
  engine_id: number;
  end_cycle: number;
  ground_truth_rul: number | null;
  prediction: PredictionResult;
  integrity: IntegrityResult;
  gate: GateResult;
}

// Resolve backend API URL dynamically based on environment configuration
const resolveApiBase = (): string => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (!envUrl || envUrl.trim() === '') {
    // Default to local proxy route in Vite dev mode
    return '/api';
  }
  const cleanUrl = envUrl.trim().replace(/\/+$/, '');
  // Prevent duplicate /api prefixes if user configured URL with /api already
  return cleanUrl.endsWith('/api') ? cleanUrl : `${cleanUrl}/api`;
};

export const API_BASE = resolveApiBase();

export const api = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Health check failed');
    return res.json();
  },

  async getDatasetInfo() {
    const res = await fetch(`${API_BASE}/dataset/info`);
    return res.json();
  },

  async getEngines(split: 'test' | 'train' = 'test'): Promise<EngineItem[]> {
    const res = await fetch(`${API_BASE}/engines?split=${split}`);
    return res.json();
  },

  async getEngineHistory(engineId: number, split: 'test' | 'train' = 'test'): Promise<EngineHistoryResponse> {
    const res = await fetch(`${API_BASE}/engines/${engineId}/history?split=${split}`);
    if (!res.ok) throw new Error('Failed to load engine history');
    return res.json();
  },

  async getWindow(engineId: number, endCycle?: number) {
    const url = endCycle 
      ? `${API_BASE}/engines/${engineId}/window?end_cycle=${endCycle}` 
      : `${API_BASE}/engines/${engineId}/window`;
    const res = await fetch(url);
    return res.json();
  },

  async calculateIntegrity(engineId: number, endCycle?: number): Promise<IntegrityResult & { engine_id: number; end_cycle: number; sensor_metadata: Record<string, SensorMetadataItem> }> {
    const res = await fetch(`${API_BASE}/integrity/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ engine_id: engineId, end_cycle: endCycle })
    });
    return res.json();
  },

  async predictRUL(payload: {
    engine_id: number;
    end_cycle?: number;
    model_name?: string;
    tau_l?: number;
    tau_h?: number;
    w_max?: number;
    r_crit?: number;
  }): Promise<AnalysisResponse> {
    const res = await fetch(`${API_BASE}/predict/rul`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Prediction failed');
    return res.json();
  },

  async compareModels(payload: {
    engine_id: number;
    end_cycle?: number;
    tau_l?: number;
    tau_h?: number;
    w_max?: number;
    r_crit?: number;
  }) {
    const res = await fetch(`${API_BASE}/predict/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async simulateFault(payload: {
    engine_id: number;
    end_cycle?: number;
    sensor_name: string;
    fault_type: string;
    severity: string;
    model_name?: string;
    tau_l?: number;
    tau_h?: number;
    w_max?: number;
    r_crit?: number;
  }) {
    const res = await fetch(`${API_BASE}/fault/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Fault simulation failed');
    return res.json();
  },

  async getPerformance() {
    const res = await fetch(`${API_BASE}/performance`);
    return res.json();
  },

  async getAnalytics() {
    const res = await fetch(`${API_BASE}/analytics`);
    return res.json();
  },

  async getReportsSummary() {
    const res = await fetch(`${API_BASE}/reports/summary`);
    return res.json();
  },

  async getHistory() {
    const res = await fetch(`${API_BASE}/history`);
    return res.json();
  }
};
