import numpy as np
from typing import Dict, Any, List

def compute_sensor_integrity(
    window: np.ndarray,
    sensor_names: List[str],
    scaler: Dict[str, Dict[str, float]],
    correlation_matrix: Dict[str, Dict[str, float]]
) -> Dict[str, Any]:
    """
    Computes research sensor integrity across all 14 sensors in a 30-cycle observation window.
    window: shape (30, 14), normalized to [0, 1] or raw.
    Returns:
    - overall_score: float in [0.0, 1.0]
    - sensor_scores: dict mapping sensor_name -> min(missing, noise, cross, stuck)
    - component_scores: dict mapping sensor_name -> {missing, noise, cross, stuck}
    - flags: list of diagnostic alert messages
    """
    seq_len, num_sensors = window.shape
    sensor_scores = {}
    component_scores = {}
    fault_flags = []

    per_sensor_min_scores = []

    for idx, s_name in enumerate(sensor_names):
        col_data = window[:, idx].astype(np.float64)
        s_std_nom = scaler.get(s_name, {}).get("std", 1.0)
        s_mean_nom = scaler.get(s_name, {}).get("mean", 0.0)
        s_min_val = scaler.get(s_name, {}).get("min", 0.0)
        s_max_val = scaler.get(s_name, {}).get("max", 1.0)
        s_range = max(s_max_val - s_min_val, 1e-4)

        # 1. Missing Data Score
        n_nan = np.isnan(col_data).sum() + np.isinf(col_data).sum()
        s_missing = float(1.0 - (n_nan / seq_len))
        if s_missing < 0.95:
            fault_flags.append(f"{s_name.upper()}: High missing/dropped sample rate ({int(n_nan)}/{seq_len})")

        # Clean array for remaining checks if NaNs exist
        clean_data = np.nan_to_num(col_data, nan=0.0)

        # Normalized data scale detection: if data is in [0, 1] range, range is 1.0
        is_normalized = (np.nanmax(clean_data) <= 5.0 and np.nanmin(clean_data) >= -1.0)
        eff_range = 1.0 if is_normalized else s_range

        # 2. Stuck-at Fault Detection
        # Check standard deviation of signal across the window
        val_std = float(np.std(clean_data))
        # Check consecutive identical values
        diffs = np.abs(np.diff(clean_data))
        zero_diffs = int((diffs < 1e-5).sum())

        if zero_diffs >= 8 or val_std < (1e-4 * eff_range):
            # High probability of stuck-at frozen sensor
            s_stuck = max(0.0, float(1.0 - (zero_diffs / (seq_len - 1))))
            fault_flags.append(f"{s_name.upper()}: Stuck-at fault detected ({zero_diffs} frozen cycle transitions)")
        else:
            s_stuck = 1.0

        # 3. High-Frequency Noise Score
        # Successive differences indicate jitter/noise relative to expected variation
        noise_metric = float(np.std(diffs)) if len(diffs) > 0 else 0.0
        # Expected nominal consecutive difference std for turbofan sensors is around 0.02 - 0.05 of eff_range
        expected_noise_thresh = eff_range * 0.04
        noise_ratio = noise_metric / (expected_noise_thresh + 1e-6)
        if noise_ratio > 1.25:
            s_noise = float(np.exp(-0.5 * (noise_ratio - 1.0)))
            s_noise = max(0.0, min(1.0, s_noise))
            if s_noise < 0.85:
                fault_flags.append(f"{s_name.upper()}: Excessive high-frequency noise/jitter (SNR degraded)")
        else:
            s_noise = 1.0

        # 4. Cross-Sensor Consistency & Drift
        # Check against correlated partner sensors
        cross_penalties = []
        if correlation_matrix and s_name in correlation_matrix:
            s_corrs = correlation_matrix[s_name]
            for other_s, exp_corr in s_corrs.items():
                if other_s != s_name and abs(exp_corr) >= 0.75 and other_s in sensor_names:
                    other_idx = sensor_names.index(other_s)
                    other_data = np.nan_to_num(window[:, other_idx], nan=0.0)
                    if np.std(clean_data) > 1e-5 and np.std(other_data) > 1e-5:
                        obs_corr = np.corrcoef(clean_data, other_data)[0, 1]
                        if not np.isnan(obs_corr):
                            # Deviation from expected physical correlation sign
                            if (exp_corr > 0 and obs_corr < -0.2) or (exp_corr < 0 and obs_corr > 0.2):
                                cross_penalties.append(0.35)
        
        # Check for unilateral severe monotonic drift in second half
        half = seq_len // 2
        first_half_mean = np.mean(clean_data[:half])
        second_half_mean = np.mean(clean_data[half:])
        half_diff = abs(second_half_mean - first_half_mean) / s_range
        if half_diff > 0.40:
            cross_penalties.append(min(0.5, half_diff * 0.6))
            fault_flags.append(f"{s_name.upper()}: Uncharacteristic signal drift detected in second half")

        s_cross = max(0.0, 1.0 - sum(cross_penalties))

        # Per-sensor integrity score: minimum of four component scores
        s_composite = min(s_missing, s_noise, s_cross, s_stuck)
        s_composite = round(float(np.clip(s_composite, 0.0, 1.0)), 4)

        sensor_scores[s_name] = s_composite
        component_scores[s_name] = {
            "missing": round(float(s_missing), 4),
            "noise": round(float(s_noise), 4),
            "cross_consistency": round(float(s_cross), 4),
            "stuck_at": round(float(s_stuck), 4),
            "composite": s_composite
        }
        per_sensor_min_scores.append(s_composite)

    # Window overall integrity score: mean of the 14 per-sensor scores
    overall_score = float(np.mean(per_sensor_min_scores))
    overall_score = round(float(np.clip(overall_score, 0.0, 1.0)), 4)

    return {
        "overall_score": overall_score,
        "overall_percentage": round(overall_score * 100.0, 1),
        "sensor_scores": sensor_scores,
        "component_scores": component_scores,
        "fault_flags": fault_flags,
        "is_healthy": overall_score >= 0.85
    }
