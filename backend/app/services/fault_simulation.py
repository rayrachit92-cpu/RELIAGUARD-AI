import numpy as np
from typing import Dict, Any, List

def inject_fault(
    window: np.ndarray,
    sensor_idx: int,
    fault_type: str,
    severity: str = "medium",
    scaler: Dict[str, Dict[str, float]] = None,
    sensor_name: str = None
) -> Dict[str, Any]:
    """
    Applies synthetic benchmark corruption to a specified sensor column in a (30, 14) window.
    Fault types:
    1. 'gaussian_noise'
    2. 'linear_drift'
    3. 'stuck_at'
    4. 'missing_samples'
    Severities: 'low', 'medium', 'high'
    """
    corrupted_window = window.copy()
    seq_len = corrupted_window.shape[0]
    clean_series = window[:, sensor_idx].copy()
    corrupted_series = clean_series.copy()

    # Determine scale factor
    range_val = 1.0
    if scaler and sensor_name in scaler:
        range_val = max(scaler[sensor_name]["max"] - scaler[sensor_name]["min"], 1e-4)

    severity_multipliers = {
        "low": 0.5,
        "medium": 1.0,
        "high": 2.0
    }
    mult = severity_multipliers.get(severity.lower(), 1.0)

    if fault_type == "gaussian_noise":
        noise_std = 0.10 * mult
        noise = np.random.normal(0, noise_std, size=seq_len)
        corrupted_series = clean_series + noise

    elif fault_type == "linear_drift":
        halfway = seq_len // 2
        drift_delta = 0.40 * mult
        drift = np.zeros(seq_len)
        for t in range(halfway, seq_len):
            drift[t] = drift_delta * ((t - halfway) / (seq_len - halfway))
        corrupted_series = clean_series + drift

    elif fault_type == "stuck_at":
        halfway = seq_len // 2
        freeze_value = clean_series[halfway]
        corrupted_series[halfway:] = freeze_value

    elif fault_type == "missing_samples":
        drop_rate = {"low": 0.15, "medium": 0.35, "high": 0.65}.get(severity.lower(), 0.35)
        mask = np.random.rand(seq_len) < drop_rate
        # Ensure at least 3 samples are dropped
        if mask.sum() == 0:
            mask[:3] = True
        corrupted_series[mask] = np.nan

    corrupted_window[:, sensor_idx] = corrupted_series

    return {
        "corrupted_window": corrupted_window,
        "clean_series": clean_series.tolist(),
        "corrupted_series": np.nan_to_num(corrupted_series, nan=0.0).tolist(),
        "fault_type": fault_type,
        "severity": severity,
        "applied_sensor_idx": sensor_idx
    }
