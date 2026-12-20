import os
import json
import joblib
import numpy as np
import torch
from typing import Dict, Any, Tuple, Optional

from app.ml.models import LSTMRULPredictor, GRURULPredictor
from app.ml.dataset import SELECTED_SENSORS, WINDOW_LEN

class ModelInferenceService:
    def __init__(self, artifacts_dir: str):
        self.artifacts_dir = artifacts_dir
        self.scaler = None
        self.correlation_matrix = None
        self.sensor_metadata = None
        self.conformal_calib = None
        self.benchmark_metrics = None
        self.integrity_calibration = None
        
        self.ridge_model = None
        self.lstm_model = None
        self.gru_model = None
        
        self.models_loaded = {
            "scaler": False,
            "correlation_matrix": False,
            "ridge": False,
            "lstm": False,
            "gru": False,
            "conformal_calib": False
        }
        self.load_artifacts()

    def load_artifacts(self):
        # 1. Scaler
        scaler_path = os.path.join(self.artifacts_dir, "scaler.json")
        if os.path.exists(scaler_path):
            with open(scaler_path, "r") as f:
                self.scaler = json.load(f)
            self.models_loaded["scaler"] = True

        # 2. Correlation Matrix
        corr_path = os.path.join(self.artifacts_dir, "correlation_matrix.json")
        if os.path.exists(corr_path):
            with open(corr_path, "r") as f:
                self.correlation_matrix = json.load(f)
            self.models_loaded["correlation_matrix"] = True

        # 3. Sensor Metadata
        meta_path = os.path.join(self.artifacts_dir, "sensor_metadata.json")
        if os.path.exists(meta_path):
            with open(meta_path, "r") as f:
                self.sensor_metadata = json.load(f)

        # 4. Conformal Calibration
        calib_path = os.path.join(self.artifacts_dir, "conformal_calib.json")
        if os.path.exists(calib_path):
            with open(calib_path, "r") as f:
                self.conformal_calib = json.load(f)
            self.models_loaded["conformal_calib"] = True

        # 5. Benchmark Metrics
        bench_path = os.path.join(self.artifacts_dir, "benchmark_metrics.json")
        if os.path.exists(bench_path):
            with open(bench_path, "r") as f:
                self.benchmark_metrics = json.load(f)

        # 6. Ridge Model
        ridge_path = os.path.join(self.artifacts_dir, "ridge_model.joblib")
        if os.path.exists(ridge_path):
            try:
                self.ridge_model = joblib.load(ridge_path)
                self.models_loaded["ridge"] = True
            except Exception as e:
                print(f"Error loading Ridge model: {e}")

        # 7. LSTM Model
        lstm_path = os.path.join(self.artifacts_dir, "lstm_model.pt")
        if os.path.exists(lstm_path):
            try:
                self.lstm_model = LSTMRULPredictor(input_dim=14, hidden_dim=64, num_layers=2, dropout=0.2)
                self.lstm_model.load_state_dict(torch.load(lstm_path, map_location=torch.device('cpu')))
                self.models_loaded["lstm"] = True
            except Exception as e:
                print(f"Error loading LSTM model: {e}")

        # 8. GRU Model
        gru_path = os.path.join(self.artifacts_dir, "gru_model.pt")
        if os.path.exists(gru_path):
            try:
                self.gru_model = GRURULPredictor(input_dim=14, hidden_dim=64, num_layers=2, dropout=0.2)
                self.gru_model.load_state_dict(torch.load(gru_path, map_location=torch.device('cpu')))
                self.models_loaded["gru"] = True
            except Exception as e:
                print(f"Error loading GRU model: {e}")

    def get_status(self) -> Dict[str, Any]:
        return {
            "all_loaded": all(self.models_loaded.values()),
            "details": self.models_loaded,
            "architecture_info": {
                "LSTM": {
                    "type": "2-layer LSTM",
                    "hidden_dim": 64,
                    "dropout": 0.2,
                    "gates": ["forget_gate", "input_gate", "output_gate", "cell_state"],
                    "checkpoint": "backend/artifacts/lstm_model.pt"
                },
                "GRU": {
                    "type": "2-layer GRU",
                    "hidden_dim": 64,
                    "dropout": 0.2,
                    "gates": ["update_gate", "reset_gate", "hidden_state"],
                    "checkpoint": "backend/artifacts/gru_model.pt"
                },
                "Ridge": {
                    "type": "L2 Regularized Linear Regression",
                    "alpha": 100.0,
                    "checkpoint": "backend/artifacts/ridge_model.joblib"
                }
            }
        }

    def predict_window(
        self,
        window: np.ndarray,
        model_name: str = "LSTM",
        n_mc_passes: int = 30
    ) -> Dict[str, Any]:
        """
        Runs RUL prediction on a (30, 14) normalized window.
        model_name: 'LSTM', 'GRU', 'Ridge'
        """
        model_name = model_name.upper()
        
        # Verify model loading
        if model_name == "LSTM" and not self.models_loaded["lstm"]:
            return {"error": "MODEL NOT LOADED", "model": "LSTM", "details": "lstm_model.pt missing"}
        if model_name == "GRU" and not self.models_loaded["gru"]:
            return {"error": "MODEL NOT LOADED", "model": "GRU", "details": "gru_model.pt missing"}
        if model_name == "RIDGE" and not self.models_loaded["ridge"]:
            return {"error": "MODEL NOT LOADED", "model": "Ridge", "details": "ridge_model.joblib missing"}

        # Handle NaNs if present (e.g. from corruption)
        clean_window = np.nan_to_num(window, nan=0.0).astype(np.float32)
        if clean_window.shape != (WINDOW_LEN, len(SELECTED_SENSORS)):
            return {"error": f"Invalid window shape {clean_window.shape}, expected (30, 14)"}

        # 1. RIDGE INFERENCE
        if model_name == "RIDGE":
            flat = clean_window.reshape(1, -1)
            pred = float(self.ridge_model.predict(flat)[0])
            pred = max(0.0, min(125.0, pred))
            
            # Analytical residual variance for Ridge
            q_ridge = self.conformal_calib.get("q_ridge", 18.0) if self.conformal_calib else 18.0
            uncertainty = round(q_ridge / 1.645, 2)
            lower = max(0.0, pred - q_ridge)
            upper = min(125.0, pred + q_ridge)
            return {
                "model": "Ridge",
                "predicted_rul": round(pred, 2),
                "uncertainty": uncertainty,
                "mc_passes": [round(pred, 2)],
                "conformal_interval": {
                    "lower": round(lower, 2),
                    "upper": round(upper, 2),
                    "width": round(upper - lower, 2),
                    "target_coverage": 0.90,
                    "calibrated": self.models_loaded["conformal_calib"]
                }
            }

        # 2. NEURAL INFERENCE (LSTM or GRU) with MC Dropout
        target_model = self.lstm_model if model_name == "LSTM" else self.gru_model
        q_val = self.conformal_calib.get("q_lstm" if model_name == "LSTM" else "q_gru", 14.5) if self.conformal_calib else 14.5

        # Enable dropout during inference
        target_model.train()
        x_tensor = torch.from_numpy(clean_window).unsqueeze(0) # (1, 30, 14)

        mc_passes = []
        with torch.no_grad():
            for _ in range(n_mc_passes):
                out = target_model(x_tensor).item()
                # Clip raw pass to valid operational RUL range [0, 125]
                clipped_pass = float(np.clip(out, 0.0, 125.0))
                mc_passes.append(clipped_pass)

        mc_passes = np.array(mc_passes, dtype=np.float32)
        mean_pred = float(np.mean(mc_passes))
        std_pred = float(np.std(mc_passes))

        # Conformal prediction interval
        margin = q_val * max(std_pred, 1.0)
        lower_bound = max(0.0, mean_pred - margin)
        upper_bound = min(125.0, mean_pred + margin)

        return {
            "model": model_name,
            "predicted_rul": round(mean_pred, 2),
            "uncertainty": round(std_pred, 2),
            "mc_passes": [round(float(p), 2) for p in mc_passes],
            "conformal_interval": {
                "lower": round(lower_bound, 2),
                "upper": round(upper_bound, 2),
                "width": round(upper_bound - lower_bound, 2),
                "quantile": round(q_val, 4),
                "target_coverage": 0.90,
                "calibrated": self.models_loaded["conformal_calib"]
            }
        }
