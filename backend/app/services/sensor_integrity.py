import numpy as np
from typing import Dict, Any, List, Optional


def calibrate_sensor_integrity(
    windows: np.ndarray,
    sensor_names: List[str],
) -> Dict[str, Dict[str, float]]:
    """Build per-sensor clean-reference bands from held-out, uncorrupted windows.

    ``windows`` is expected to contain naturally varying 30-cycle windows from
    the clean FD001 calibration engines, scaled with the training-set scaler.
    The 90th percentile is the normal-variation boundary; the fault boundary is
    the greater of the 99th percentile and 1.5x the normal boundary. The wide
    warning band avoids treating ordinary engine degradation as sensor noise.
    """
    values = np.asarray(windows, dtype=np.float64)
    if values.ndim != 3 or values.shape[0] < 20:
        raise ValueError("Integrity calibration requires at least 20 (window, cycle, sensor) samples")
    if values.shape[2] != len(sensor_names):
        raise ValueError("Calibration sensor dimension does not match sensor_names")

    calibration: Dict[str, Dict[str, float]] = {}
    for index, name in enumerate(sensor_names):
        sensor_windows = values[:, :, index]
        diff_noise = np.nanstd(np.diff(sensor_windows, axis=1), axis=1)
        half = sensor_windows.shape[1] // 2
        drift = np.abs(np.nanmean(sensor_windows[:, half:], axis=1) - np.nanmean(sensor_windows[:, :half], axis=1))
        # The split computation above is per-window and leaves a single value per window.
        noise_warning = float(np.nanquantile(diff_noise, 0.90))
        noise_p99 = float(np.nanquantile(diff_noise, 0.99))
        drift_warning = float(np.nanquantile(drift, 0.90))
        drift_p99 = float(np.nanquantile(drift, 0.99))
        calibration[name] = {
            "noise_warning": max(noise_warning, 1e-6),
            "noise_fault": max(noise_p99, noise_warning * 1.5, 1e-6),
            "drift_warning": max(drift_warning, 1e-6),
            "drift_fault": max(drift_p99, drift_warning * 1.5, 1e-6),
        }
    return calibration


def _band_score(value: float, warning_limit: float, fault_limit: float) -> float:
    """Score calibrated deviations smoothly: 1 healthy, 0.55 at fault boundary."""
    if not np.isfinite(value):
        return 0.0
    if value <= warning_limit:
        return 1.0
    span = max(fault_limit - warning_limit, warning_limit * 0.05, 1e-8)
    if value <= fault_limit:
        return float(1.0 - 0.45 * ((value - warning_limit) / span))
    excess = (value - fault_limit) / max(fault_limit, 1e-8)
    return float(max(0.0, 0.55 * np.exp(-2.5 * excess)))


def _longest_true_run(mask: np.ndarray) -> int:
    best = run = 0
    for value in mask:
        if value:
            run += 1
            best = max(best, run)
        else:
            run = 0
    return best


def _fill_invalid(values: np.ndarray) -> np.ndarray:
    finite = np.isfinite(values)
    if finite.all():
        return values.copy()
    if finite.sum() == 0:
        return np.zeros_like(values, dtype=np.float64)
    positions = np.arange(values.size)
    return np.interp(positions, positions[finite], values[finite])


def compute_sensor_integrity(
    window: np.ndarray,
    sensor_names: List[str],
    scaler: Dict[str, Dict[str, float]],
    correlation_matrix: Dict[str, Dict[str, float]],
    calibration: Optional[Dict[str, Dict[str, float]]] = None,
) -> Dict[str, Any]:
    """Score each sensor independently across missingness, noise, consistency,
    stuck-at behavior, and drift. Scores use calibrated clean-window bands when
    available; callers without calibration receive a conservative scaled-data
    fallback for backwards compatibility.
    """
    data = np.asarray(window, dtype=np.float64)
    if data.ndim != 2 or data.shape[1] != len(sensor_names) or data.shape[0] < 3:
        raise ValueError("Sensor integrity expects a (cycles, sensors) window with at least 3 rows")
    seq_len = data.shape[0]
    sensor_scores: Dict[str, float] = {}
    sensor_statuses: Dict[str, str] = {}
    component_scores: Dict[str, Dict[str, float]] = {}
    fault_flags: List[str] = []
    critical_faults: List[str] = []
    half = seq_len // 2

    for idx, name in enumerate(sensor_names):
        observed = data[:, idx]
        valid = np.isfinite(observed)
        invalid_count = int((~valid).sum())
        missing_score = float(valid.mean())
        clean = _fill_invalid(observed)

        sensor_cal = (calibration or {}).get(name, {})
        if sensor_cal:
            noise_warning = sensor_cal["noise_warning"]
            noise_fault = sensor_cal["noise_fault"]
            drift_warning = sensor_cal["drift_warning"]
            drift_fault = sensor_cal["drift_fault"]
        else:
            # Compatibility fallback for direct callers without the calibration
            # service. Production API requests use empirical FD001 calibration.
            noise_warning, noise_fault = 0.15, 0.225
            drift_warning, drift_fault = 0.10, 0.15

        differences = np.diff(clean)
        noise_metric = float(np.std(differences)) if differences.size else 0.0
        noise_score = _band_score(noise_metric, noise_warning, noise_fault)

        # Count only a sustained run of frozen samples. Quantized sensors may
        # legitimately repeat values at separated cycles, so scattered repeats
        # do not trigger a stuck-at alarm.
        scaler_min = scaler.get(name, {}).get("min", 0.0)
        scaler_max = scaler.get(name, {}).get("max", 1.0)
        sensor_range = max(float(scaler_max - scaler_min), 1e-8)
        normalized = np.nanmax(np.abs(clean)) <= 5.0
        repeat_tolerance = 1e-5 if normalized else sensor_range * 1e-7
        repeat_run = _longest_true_run(np.abs(differences) <= repeat_tolerance)
        stuck_run_limit = max(8, int(np.ceil((seq_len - 1) * 0.30)))
        stuck_score = 0.0 if repeat_run >= stuck_run_limit or float(np.std(clean)) <= 1e-8 else 1.0

        drift_metric = float(abs(np.mean(clean[half:]) - np.mean(clean[:half])))
        drift_score = _band_score(drift_metric, drift_warning, drift_fault)

        # Compare only sensors whose clean training correlation is strong enough
        # to establish a directional relationship. This preserves the existing
        # sign-consistency research check while isolating its score from drift.
        cross_penalties = []
        expected_correlations = correlation_matrix.get(name, {}) if correlation_matrix else {}
        for other_name, expected_corr in expected_correlations.items():
            if other_name == name or abs(float(expected_corr)) < 0.75 or other_name not in sensor_names:
                continue
            other_idx = sensor_names.index(other_name)
            other = _fill_invalid(data[:, other_idx])
            if float(np.std(clean)) <= 1e-8 or float(np.std(other)) <= 1e-8:
                continue
            observed_corr = float(np.corrcoef(clean, other)[0, 1])
            if np.isfinite(observed_corr) and ((expected_corr > 0 and observed_corr < -0.2) or (expected_corr < 0 and observed_corr > 0.2)):
                cross_penalties.append(0.35)
        cross_score = max(0.0, 1.0 - sum(cross_penalties))

        # Weakest-link composite retains the established per-sensor methodology,
        # now including drift as its own independently visible check.
        composite = float(np.clip(min(missing_score, noise_score, cross_score, stuck_score, drift_score), 0.0, 1.0))
        composite = round(composite, 4)
        status = "HEALTHY" if composite >= 0.85 else "WARNING" if composite >= 0.50 else "FAULT"

        sensor_scores[name] = composite
        sensor_statuses[name] = status
        component_scores[name] = {
            "missing": round(missing_score, 4),
            "noise": round(noise_score, 4),
            "cross_consistency": round(cross_score, 4),
            "stuck_at": round(stuck_score, 4),
            "drift": round(drift_score, 4),
            "composite": composite,
        }

        if invalid_count:
            fault_flags.append(f"{name.upper()}: {invalid_count}/{seq_len} samples are missing or non-finite")
        if noise_score < 0.85:
            fault_flags.append(f"{name.upper()}: high-frequency noise exceeds its clean calibration band")
        if drift_score < 0.85:
            fault_flags.append(f"{name.upper()}: drift exceeds its clean calibration band")
        if cross_score < 0.85:
            fault_flags.append(f"{name.upper()}: cross-sensor direction conflicts with clean calibration")
        if stuck_score < 1.0:
            fault_flags.append(f"{name.upper()}: sustained stuck-at run ({repeat_run} consecutive transitions)")
        if status == "FAULT":
            critical_faults.append(name)

    overall_score = round(float(np.mean(list(sensor_scores.values()))), 4)
    return {
        "overall_score": overall_score,
        "overall_percentage": round(overall_score * 100.0, 1),
        "sensor_scores": sensor_scores,
        "sensor_statuses": sensor_statuses,
        "component_scores": component_scores,
        "fault_flags": fault_flags,
        "critical_sensor_faults": critical_faults,
        "has_critical_sensor_fault": bool(critical_faults),
        "healthy_sensor_count": sum(status == "HEALTHY" for status in sensor_statuses.values()),
        "warning_sensor_count": sum(status == "WARNING" for status in sensor_statuses.values()),
        "fault_sensor_count": sum(status == "FAULT" for status in sensor_statuses.values()),
        "is_healthy": all(status == "HEALTHY" for status in sensor_statuses.values()),
    }
