from typing import Dict, Any, Optional
import math

def evaluate_reliability_gate(
    integrity_score: float,
    predicted_rul: Optional[float],
    lower_bound: Optional[float],
    upper_bound: Optional[float],
    interval_width: Optional[float],
    uncertainty: Optional[float],
    tau_l: float = 0.70,
    tau_h: float = 0.85,
    w_max: float = 58.11,
    r_crit: float = 15.0,
    critical_sensor_fault: bool = False,
    warning_sensor_count: int = 0,
) -> Dict[str, Any]:
    """
    Core Research Contribution: Reliability Decision Gate.
    Determines whether to ESTIMATE, INSPECT, or ABSTAIN based on sensor integrity and conformal prediction interval.
    """
    reasons = []
    triggered_conditions = []

    try:
        invalid_prediction = any(value is None or not math.isfinite(float(value)) for value in (predicted_rul, lower_bound, upper_bound, interval_width, uncertainty))
    except (TypeError, ValueError, OverflowError):
        invalid_prediction = True

    # 1. ABSTAIN on a critically damaged sensor, invalid model output, or
    # engine-level integrity below the established lower threshold.
    if integrity_score < tau_l or critical_sensor_fault or invalid_prediction:
        decision = "ABSTAIN"
        if integrity_score < tau_l:
            reasons.append(f"Engine integrity score S ({integrity_score * 100:.1f}%) is below lower threshold τ_l ({tau_l * 100:.1f}%).")
            triggered_conditions.append("S < tau_l")
        if critical_sensor_fault:
            reasons.append("At least one sensor has a critical integrity fault; the engine input window is not eligible for RUL release.")
            triggered_conditions.append("critical_sensor_fault")
        if invalid_prediction:
            reasons.append("The prediction or uncertainty interval is missing or invalid; no RUL can be safely released.")
            triggered_conditions.append("invalid_prediction")
        
        # In ABSTAIN, never release an ordinary operational RUL
        return {
            "decision": decision,
            "color": "red",
            "badge": "CRITICAL / ABSTAIN",
            "rul_released": None,
            "raw_rul_withheld": predicted_rul,
            "prediction_interval_released": None,
            "integrity_score": integrity_score,
            "thresholds": {"tau_l": tau_l, "tau_h": tau_h, "w_max": w_max, "r_crit": r_crit},
            "reasons": reasons,
            "triggered_conditions": triggered_conditions,
            "action_recommendation": "Do not use an RUL estimate from this window. Verify the flagged sensor data, then reassess."
        }

    # 2. INSPECT checks
    inspect_triggers = []
    if integrity_score < tau_h:
        inspect_triggers.append(
            f"Marginal sensor integrity S ({integrity_score * 100:.1f}%) is below upper nominal threshold τ_h ({tau_h * 100:.1f}%)."
        )
        triggered_conditions.append("S < tau_h")

    if warning_sensor_count > 0:
        inspect_triggers.append(f"{warning_sensor_count} sensor(s) are in WARNING status based on clean-data calibration bands.")
        triggered_conditions.append("warning_sensor_present")

    if interval_width is not None and interval_width > w_max:
        inspect_triggers.append(
            f"Prediction interval width ({interval_width:.1f} cycles) exceeds maximum allowable tolerance w_max ({w_max:.1f} cycles), indicating high model epistemic uncertainty."
        )
        triggered_conditions.append("w > w_max")

    if lower_bound is not None and lower_bound < r_crit:
        inspect_triggers.append(
            f"Lower prediction bound ({lower_bound:.1f} cycles) is below critical maintenance horizon r_crit ({r_crit:.1f} cycles), indicating imminent failure hazard."
        )
        triggered_conditions.append("lower_bound < r_crit")

    if inspect_triggers:
        decision = "INSPECT"
        reasons.extend(inspect_triggers)
        reasons.append("Conditional advisory: Manual borescope or line maintenance inspection strongly recommended.")
        return {
            "decision": decision,
            "color": "amber",
            "badge": "ADVISORY / INSPECT",
            "rul_released": predicted_rul,
            "prediction_interval_released": {
                "lower": lower_bound,
                "upper": upper_bound,
                "width": interval_width,
                "uncertainty": uncertainty
            },
            "integrity_score": integrity_score,
            "thresholds": {"tau_l": tau_l, "tau_h": tau_h, "w_max": w_max, "r_crit": r_crit},
            "reasons": reasons,
            "triggered_conditions": triggered_conditions,
            "action_recommendation": "Review the triggered sensor and uncertainty conditions; verify the relevant telemetry before relying on the estimate."
        }

    # 3. ESTIMATE
    decision = "ESTIMATE"
    reasons.append("All sensor integrity and uncertainty criteria satisfied.")
    reasons.append(f"Sensor integrity S ({integrity_score * 100:.1f}%) ≥ τ_h ({tau_h * 100:.1f}%).")
    reasons.append(f"Prediction interval width ({interval_width:.1f} cycles) ≤ w_max ({w_max:.1f} cycles).")
    reasons.append(f"Lower bound ({lower_bound:.1f} cycles) ≥ r_crit ({r_crit:.1f} cycles).")

    return {
        "decision": decision,
        "color": "green",
        "badge": "NOMINAL / ESTIMATE",
        "rul_released": predicted_rul,
        "prediction_interval_released": {
            "lower": lower_bound,
            "upper": upper_bound,
            "width": interval_width,
            "uncertainty": uncertainty
        },
        "integrity_score": integrity_score,
        "thresholds": {"tau_l": tau_l, "tau_h": tau_h, "w_max": w_max, "r_crit": r_crit},
        "reasons": reasons,
        "triggered_conditions": [],
        "action_recommendation": "Engine operating within nominal reliability envelope. Continue scheduled flight cycles."
    }
