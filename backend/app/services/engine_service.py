import os
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional

from app.ml.dataset import (
    load_raw_dataset,
    compute_train_rul,
    scale_features,
    SELECTED_SENSORS,
    SENSOR_METADATA,
    WINDOW_LEN,
    RUL_CAP
)

class EngineDataService:
    def __init__(self, data_dir: str, scaler: Optional[Dict[str, Dict[str, float]]] = None):
        self.data_dir = data_dir
        self.scaler = scaler
        self.train_df = None
        self.test_df = None
        self.test_ruls = None
        self.test_rul_by_engine: Dict[int, float] = {}
        self.load_data()

    def load_data(self):
        try:
            train_df, test_df, rul_arr = load_raw_dataset(self.data_dir)
            self.train_df = compute_train_rul(train_df, cap=RUL_CAP)
            self.test_df = test_df
            self.test_ruls = rul_arr
            # FD001's RUL file is positional: its rows correspond to test engine
            # trajectories ordered by engine ID. Keep that association explicit
            # instead of treating an ID as a dataframe/list offset.
            self.test_rul_by_engine = self.map_test_rul_by_engine(test_df, rul_arr)
            print(f"Loaded {len(train_df)} train records and {len(test_df)} test records.")
        except Exception as e:
            print(f"Error loading C-MAPSS dataset: {e}")

    @staticmethod
    def map_test_rul_by_engine(test_df: pd.DataFrame, rul_values: np.ndarray) -> Dict[int, float]:
        rul_values = np.asarray(rul_values).reshape(-1)
        engine_ids = sorted(int(value) for value in test_df["engine_id"].unique())
        if len(engine_ids) != len(rul_values):
            return {}
        return {
            engine_id: float(rul_values[index])
            for index, engine_id in enumerate(engine_ids)
        }

    def get_dataset_info(self) -> Dict[str, Any]:
        return {
            "dataset_name": "NASA C-MAPSS FD001",
            "operating_condition": "Sea Level (Single Condition)",
            "fault_mode": "HPC Degradation",
            "train_engines_count": 100,
            "test_engines_count": 100,
            "total_sensors": 21,
            "selected_sensors_count": 14,
            "selected_sensors": SELECTED_SENSORS,
            "low_variance_removed": ["s1", "s5", "s6", "s10", "s16", "s18", "s19"],
            "rul_cap": RUL_CAP,
            "window_len": WINDOW_LEN
        }

    def list_engines(self, split: str = "test") -> List[Dict[str, Any]]:
        df = self.test_df if split == "test" else self.train_df
        if df is None:
            return []

        engines = []
        for engine_id, group in df.groupby("engine_id"):
            max_cycle = int(group["cycle"].max())
            gt_rul = None
            if split == "test":
                gt_rul = self.test_rul_by_engine.get(int(engine_id))
            elif split == "train":
                gt_rul = 0.0 # Failed at max_cycle

            engines.append({
                "engine_id": int(engine_id),
                "total_cycles": max_cycle,
                "sensor_count": len(SELECTED_SENSORS),
                "ground_truth_rul": gt_rul,
                "has_ground_truth": gt_rul is not None,
                "min_cycle_required": WINDOW_LEN,
                "valid_for_analysis": max_cycle >= WINDOW_LEN
            })
        return engines

    def get_engine_sensor_history(
        self,
        engine_id: int,
        split: str = "test"
    ) -> Dict[str, Any]:
        df = self.test_df if split == "test" else self.train_df
        if df is None:
            return {"error": "Dataset not loaded"}

        engine_data = df[df["engine_id"] == engine_id].sort_values("cycle")
        if engine_data.empty:
            return {"error": f"Engine {engine_id} not found"}

        cycles = engine_data["cycle"].tolist()
        
        # Raw sensor readings
        raw_sensors = {}
        for s in SELECTED_SENSORS:
            raw_sensors[s] = [round(float(v), 3) for v in engine_data[s].tolist()]

        # Scaled sensor readings
        scaled_sensors = {}
        if self.scaler:
            scaled_df = scale_features(engine_data, self.scaler)
            for s in SELECTED_SENSORS:
                scaled_sensors[s] = [round(float(v), 4) for v in scaled_df[s].tolist()]

        gt_rul = None
        if split == "test":
            gt_rul = self.test_rul_by_engine.get(int(engine_id))

        return {
            "engine_id": engine_id,
            "split": split,
            "total_cycles": len(cycles),
            "cycles": cycles,
            "ground_truth_rul": gt_rul,
            "raw_sensors": raw_sensors,
            "scaled_sensors": scaled_sensors,
            "sensor_metadata": SENSOR_METADATA
        }

    def get_window_data(
        self,
        engine_id: int,
        end_cycle: Optional[int] = None,
        split: str = "test"
    ) -> Dict[str, Any]:
        df = self.test_df if split == "test" else self.train_df
        if df is None:
            return {"error": "Dataset not loaded"}

        engine_data = df[df["engine_id"] == engine_id].sort_values("cycle")
        if engine_data.empty:
            return {"error": f"Engine {engine_id} not found"}

        max_cycle = int(engine_data["cycle"].max())
        if end_cycle is None or end_cycle > max_cycle:
            end_cycle = max_cycle

        if end_cycle < WINDOW_LEN:
            return {"error": f"end_cycle {end_cycle} is less than required window length {WINDOW_LEN}"}

        start_cycle = end_cycle - WINDOW_LEN + 1
        window_df = engine_data[(engine_data["cycle"] >= start_cycle) & (engine_data["cycle"] <= end_cycle)]

        raw_matrix = window_df[SELECTED_SENSORS].values.astype(np.float32)
        
        # Scaled matrix
        if self.scaler:
            scaled_window_df = scale_features(window_df, self.scaler)
            scaled_matrix = scaled_window_df[SELECTED_SENSORS].values.astype(np.float32)
        else:
            scaled_matrix = raw_matrix

        gt_rul = None
        if split == "test":
            # If at the last cycle of the test engine, the ground truth is exact RUL_FD001
            # If earlier cycle, gt_rul = RUL_FD001 + (max_cycle - end_cycle)
            base_gt = self.test_rul_by_engine.get(int(engine_id))
            if base_gt is not None:
                gt_rul = base_gt + (max_cycle - end_cycle)

        return {
            "engine_id": engine_id,
            "start_cycle": start_cycle,
            "end_cycle": end_cycle,
            "window_len": WINDOW_LEN,
            "raw_matrix": raw_matrix,
            "scaled_matrix": scaled_matrix,
            "ground_truth_rul": gt_rul,
            "selected_sensors": SELECTED_SENSORS
        }
