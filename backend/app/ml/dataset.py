import os
import json
import numpy as np
import pandas as pd
from typing import Tuple, List, Dict, Any

# Sensor column definitions for C-MAPSS FD001
ALL_COLUMNS = [
    "engine_id", "cycle", "op_setting_1", "op_setting_2", "op_setting_3",
    "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10",
    "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s18", "s19", "s20", "s21"
]

# 14 selected informative sensors (7 constant/low-variance removed: s1, s5, s6, s10, s16, s18, s19)
SELECTED_SENSORS = [
    "s2", "s3", "s4", "s7", "s8", "s9", "s11", "s12", "s13", "s14", "s15", "s17", "s20", "s21"
]

SENSOR_METADATA = {
    "s2": {"name": "LPC Outlet Temperature", "unit": "°R", "nominal": 642.0, "desc": "Total temperature at low-pressure compressor outlet"},
    "s3": {"name": "HPC Outlet Temperature", "unit": "°R", "nominal": 1590.0, "desc": "Total temperature at high-pressure compressor outlet"},
    "s4": {"name": "LPT Outlet Temperature", "unit": "°R", "nominal": 1405.0, "desc": "Total temperature at low-pressure turbine outlet"},
    "s7": {"name": "HPC Outlet Pressure", "unit": "psia", "nominal": 553.5, "desc": "Total pressure at high-pressure compressor outlet"},
    "s8": {"name": "Physical Fan Speed", "unit": "rpm", "nominal": 2388.0, "desc": "Physical rotational speed of turbofan rotor"},
    "s9": {"name": "Physical Core Speed", "unit": "rpm", "nominal": 9050.0, "desc": "Physical rotational speed of high-pressure core shaft"},
    "s11": {"name": "HPC Static Pressure", "unit": "psia", "nominal": 47.5, "desc": "Static pressure at HPC exit diffuser"},
    "s12": {"name": "Fuel Flow Ratio", "unit": "pps/psia", "nominal": 521.8, "desc": "Ratio of fuel mass flow rate to Ps30 pressure"},
    "s13": {"name": "Corrected Fan Speed", "unit": "rpm", "nominal": 2388.0, "desc": "Aerodynamically corrected fan rotational speed"},
    "s14": {"name": "Corrected Core Speed", "unit": "rpm", "nominal": 8135.0, "desc": "Aerodynamically corrected core engine speed"},
    "s15": {"name": "Bypass Duct Ratio", "unit": "--", "nominal": 8.44, "desc": "Ratio of bypass duct airflow to core mass flow"},
    "s17": {"name": "Bleed Enthalpy", "unit": "BTU/lbm", "nominal": 392.0, "desc": "Enthalpy of compressor bleed air discharge"},
    "s20": {"name": "HPT Bleed Flow", "unit": "lbm/s", "nominal": 38.9, "desc": "Cooling bleed flow to high-pressure turbine"},
    "s21": {"name": "LPT Bleed Flow", "unit": "lbm/s", "nominal": 23.3, "desc": "Cooling bleed flow to low-pressure turbine"}
}

RUL_CAP = 125
WINDOW_LEN = 30

def load_raw_dataset(data_dir: str) -> Tuple[pd.DataFrame, pd.DataFrame, np.ndarray]:
    train_path = os.path.join(data_dir, "train_FD001.txt")
    test_path = os.path.join(data_dir, "test_FD001.txt")
    rul_path = os.path.join(data_dir, "RUL_FD001.txt")

    train_df = pd.read_csv(train_path, sep=r"\s+", header=None, names=ALL_COLUMNS)
    test_df = pd.read_csv(test_path, sep=r"\s+", header=None, names=ALL_COLUMNS)
    rul_arr = np.loadtxt(rul_path)

    return train_df, test_df, rul_arr

def compute_train_rul(train_df: pd.DataFrame, cap: int = RUL_CAP) -> pd.DataFrame:
    df = train_df.copy()
    max_cycles = df.groupby("engine_id")["cycle"].max().reset_index()
    max_cycles = max_cycles.rename(columns={"cycle": "max_cycle"})
    df = df.merge(max_cycles, on="engine_id", how="left")
    df["RUL"] = df["max_cycle"] - df["cycle"]
    df["RUL"] = df["RUL"].clip(upper=cap)
    return df

def compute_scaler(train_df: pd.DataFrame) -> Dict[str, Dict[str, float]]:
    scaler = {}
    for col in SELECTED_SENSORS:
        min_val = float(train_df[col].min())
        max_val = float(train_df[col].max())
        std_val = float(train_df[col].std())
        mean_val = float(train_df[col].mean())
        # Avoid division by zero
        if max_val == min_val:
            max_val = min_val + 1.0
        scaler[col] = {
            "min": min_val,
            "max": max_val,
            "std": std_val,
            "mean": mean_val
        }
    return scaler

def scale_features(df: pd.DataFrame, scaler: Dict[str, Dict[str, float]]) -> pd.DataFrame:
    scaled_df = df.copy()
    for col in SELECTED_SENSORS:
        s_min = scaler[col]["min"]
        s_max = scaler[col]["max"]
        scaled_df[col] = (df[col] - s_min) / (s_max - s_min)
    return scaled_df

def create_sliding_windows(
    df: pd.DataFrame,
    window_len: int = WINDOW_LEN,
    has_target: bool = True
) -> Tuple[np.ndarray, np.ndarray, List[Dict[str, Any]]]:
    """
    Creates sequences of shape (N, window_len, 14) and targets (N,).
    """
    sequences = []
    targets = []
    meta = []

    for engine_id, group in df.groupby("engine_id"):
        group_features = group[SELECTED_SENSORS].values
        n_samples = len(group)
        if n_samples < window_len:
            continue
        
        group_ruls = group["RUL"].values if has_target else None

        for end_idx in range(window_len, n_samples + 1):
            start_idx = end_idx - window_len
            win = group_features[start_idx:end_idx]
            cycle_end = int(group["cycle"].iloc[end_idx - 1])
            sequences.append(win)
            meta.append({"engine_id": int(engine_id), "end_cycle": cycle_end})
            if has_target and group_ruls is not None:
                targets.append(group_ruls[end_idx - 1])

    X = np.array(sequences, dtype=np.float32)
    y = np.array(targets, dtype=np.float32) if has_target else np.empty(0, dtype=np.float32)
    return X, y, meta
