from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class PredictRequest(BaseModel):
    engine_id: int = Field(default=1, description="Turbofan engine unit number")
    end_cycle: Optional[int] = Field(default=None, description="End cycle of 30-cycle observation window")
    model_name: str = Field(default="LSTM", description="Model architecture: 'LSTM', 'GRU', 'Ridge'")
    apply_gate: bool = Field(default=True, description="Whether to evaluate reliability gate")
    tau_l: float = Field(default=0.70, description="Lower integrity threshold")
    tau_h: float = Field(default=0.85, description="Upper integrity threshold")
    w_max: float = Field(default=58.11, description="95th percentile of clean calibration-window intervals (cycles)")
    r_crit: float = Field(default=15.0, description="Critical RUL threshold")

class CompareRequest(BaseModel):
    engine_id: int = Field(default=1)
    end_cycle: Optional[int] = Field(default=None)
    tau_l: float = Field(default=0.70)
    tau_h: float = Field(default=0.85)
    w_max: float = Field(default=58.11)
    r_crit: float = Field(default=15.0)

class IntegrityRequest(BaseModel):
    engine_id: int = Field(default=1)
    end_cycle: Optional[int] = Field(default=None)

class FaultSimulationRequest(BaseModel):
    engine_id: int = Field(default=1)
    end_cycle: Optional[int] = Field(default=None)
    sensor_name: str = Field(default="s3", description="Target sensor: e.g. s2, s3, s4, s7...")
    fault_type: str = Field(default="gaussian_noise", description="'gaussian_noise', 'linear_drift', 'stuck_at', 'missing_samples'")
    severity: str = Field(default="medium", description="'low', 'medium', 'high'")
    model_name: str = Field(default="LSTM")
    tau_l: float = Field(default=0.70)
    tau_h: float = Field(default=0.85)
    w_max: float = Field(default=58.11)
    r_crit: float = Field(default=15.0)

class GateEvaluationRequest(BaseModel):
    integrity_score: float
    predicted_rul: Optional[float] = None
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None
    interval_width: Optional[float] = None
    uncertainty: Optional[float] = None
    tau_l: float = 0.70
    tau_h: float = 0.85
    w_max: float = 58.11
    r_crit: float = 15.0
    critical_sensor_fault: bool = False
    warning_sensor_count: int = 0
