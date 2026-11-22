import os
import pytest
import numpy as np
import torch
from fastapi.testclient import TestClient

from app.main import app
from app.services.inference import ModelInferenceService
from app.services.engine_service import EngineDataService
from app.services.sensor_integrity import compute_sensor_integrity
from app.services.fault_simulation import inject_fault
from app.services.reliability_gate import evaluate_reliability_gate
from app.ml.dataset import SELECTED_SENSORS

client = TestClient(app)

def test_health():
    with TestClient(app) as tc:
        resp = tc.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "online"
        assert data["dataset_loaded"] is True
        assert data["selected_sensors_count"] == 14

def test_dataset_info_and_engines():
    with TestClient(app) as tc:
        info_resp = tc.get("/api/dataset/info")
        assert info_resp.status_code == 200
        info = info_resp.json()
        assert info["dataset_name"] == "NASA C-MAPSS FD001"
        assert info["selected_sensors_count"] == 14

        eng_resp = tc.get("/api/engines")
        assert eng_resp.status_code == 200
        engines = eng_resp.json()
        assert len(engines) == 100
        assert engines[0]["engine_id"] == 1

def test_engine_history_and_window():
    with TestClient(app) as tc:
        hist_resp = tc.get("/api/engines/1/history")
        assert hist_resp.status_code == 200
        hist = hist_resp.json()
        assert "cycles" in hist
        assert len(hist["cycles"]) == hist["total_cycles"]
        assert len(hist["raw_sensors"]["s2"]) == hist["total_cycles"]

        win_resp = tc.get("/api/engines/1/window")
        assert win_resp.status_code == 200
        win = win_resp.json()
        assert win["window_len"] == 30
        assert len(win["raw_samples"]["s2"]) == 30

def test_sensor_integrity_clean_and_corrupt():
    # Clean window (e.g. constant normal values with small variance)
    dummy_window = np.ones((30, 14), dtype=np.float32) * 0.5
    # Add normal variance so not stuck
    dummy_window += np.random.normal(0, 0.05, size=(30, 14)).astype(np.float32)
    scaler = {s: {"min": 0.0, "max": 1.0, "std": 0.2, "mean": 0.5} for s in SELECTED_SENSORS}
    
    clean_res = compute_sensor_integrity(dummy_window, SELECTED_SENSORS, scaler, {})
    assert clean_res["overall_score"] > 0.80

    # Inject stuck-at fault on s3
    corrupt_window = dummy_window.copy()
    corrupt_window[15:, 1] = 0.5 # Frozen exact value for 15 cycles
    corrupt_res = compute_sensor_integrity(corrupt_window, SELECTED_SENSORS, scaler, {})
    assert corrupt_res["component_scores"]["s3"]["stuck_at"] < 1.0

def test_reliability_gate_three_decisions():
    # 1. ESTIMATE: high integrity, narrow width, safe RUL
    est_gate = evaluate_reliability_gate(
        integrity_score=0.95,
        predicted_rul=80.0,
        lower_bound=65.0,
        upper_bound=95.0,
        interval_width=30.0,
        uncertainty=3.5,
        tau_l=0.70,
        tau_h=0.85,
        w_max=35.0,
        r_crit=15.0
    )
    assert est_gate["decision"] == "ESTIMATE"
    assert est_gate["rul_released"] == 80.0

    # 2. INSPECT: integrity ok, but wide interval or near critical horizon
    insp_gate = evaluate_reliability_gate(
        integrity_score=0.88,
        predicted_rul=20.0,
        lower_bound=8.0, # < r_crit (15.0)
        upper_bound=32.0,
        interval_width=24.0,
        uncertainty=5.0
    )
    assert insp_gate["decision"] == "INSPECT"
    assert "lower_bound < r_crit" in insp_gate["triggered_conditions"]

    # 3. ABSTAIN: low integrity < tau_l
    abst_gate = evaluate_reliability_gate(
        integrity_score=0.55, # < 0.70
        predicted_rul=90.0,
        lower_bound=70.0,
        upper_bound=110.0,
        interval_width=40.0,
        uncertainty=6.0
    )
    assert abst_gate["decision"] == "ABSTAIN"
    assert abst_gate["rul_released"] is None
    assert abst_gate["raw_rul_withheld"] == 90.0

def test_lstm_and_gru_models_are_separate():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    artifacts_dir = os.path.join(base_dir, "artifacts")
    inf = ModelInferenceService(artifacts_dir=artifacts_dir)
    assert inf.models_loaded["lstm"] is True
    assert inf.models_loaded["gru"] is True
    assert inf.models_loaded["ridge"] is True

    # Check distinct model classes and weights
    lstm_params = sum(p.numel() for p in inf.lstm_model.parameters())
    gru_params = sum(p.numel() for p in inf.gru_model.parameters())
    # LSTM has 4 gates per cell vs GRU 3 gates per cell, so parameter counts must be different!
    assert lstm_params != gru_params
    assert lstm_params > gru_params

def test_prediction_endpoints():
    with TestClient(app) as tc:
        # LSTM prediction
        pred_resp = tc.post("/api/predict/rul", json={"engine_id": 1, "model_name": "LSTM"})
        assert pred_resp.status_code == 200
        pdata = pred_resp.json()
        assert "prediction" in pdata
        assert "conformal_interval" in pdata["prediction"]
        assert len(pdata["prediction"]["mc_passes"]) == 30
        assert "gate" in pdata
        assert pdata["gate"]["decision"] in ["ESTIMATE", "INSPECT", "ABSTAIN"]

        # GRU prediction
        gru_resp = tc.post("/api/predict/rul", json={"engine_id": 1, "model_name": "GRU"})
        assert gru_resp.status_code == 200
        gdata = gru_resp.json()
        assert gdata["prediction"]["model"] == "GRU"

        # Model comparison
        comp_resp = tc.post("/api/predict/compare", json={"engine_id": 1})
        assert comp_resp.status_code == 200
        cdata = comp_resp.json()
        assert "LSTM" in cdata["models"]
        assert "GRU" in cdata["models"]
        assert "Ridge" in cdata["models"]

def test_fault_simulation():
    with TestClient(app) as tc:
        sim_resp = tc.post("/api/fault/simulate", json={
            "engine_id": 1,
            "sensor_name": "s3",
            "fault_type": "gaussian_noise",
            "severity": "high",
            "model_name": "LSTM"
        })
        assert sim_resp.status_code == 200
        sdata = sim_resp.json()
        assert "clean" in sdata
        assert "corrupted" in sdata
        assert sdata["corrupted"]["integrity"]["overall_score"] < sdata["clean"]["integrity"]["overall_score"]

def test_performance_and_analytics():
    with TestClient(app) as tc:
        perf_resp = tc.get("/api/performance")
        assert perf_resp.status_code == 200
        perf = perf_resp.json()
        assert "results" in perf
        assert "LSTM" in perf["results"]["clean_benchmark"]
        assert perf["results"]["clean_benchmark"]["LSTM"]["rmse"] == 13.09

        anal_resp = tc.get("/api/analytics")
        assert anal_resp.status_code == 200
        anal = anal_resp.json()
        assert "decision_distribution" in anal
        assert "risk_coverage_curve" in anal

def test_cors_preflight_and_headers():
    with TestClient(app) as tc:
        # Preflight OPTIONS request from allowed local origin
        headers = {
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        }
        resp = tc.options("/api/predict/rul", headers=headers)
        assert resp.status_code == 200
        assert resp.headers.get("access-control-allow-origin") == "http://localhost:5173"
        assert resp.headers.get("access-control-allow-credentials") == "true"
        assert "POST" in resp.headers.get("access-control-allow-methods", "")

        # GET request with allowed origin header
        get_resp = tc.get("/api/health", headers={"Origin": "http://127.0.0.1:5173"})
        assert get_resp.status_code == 200
        assert get_resp.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"
        assert get_resp.headers.get("access-control-allow-credentials") == "true"

        # Disallowed untrusted origin should not receive access-control-allow-origin
        bad_resp = tc.get("/api/health", headers={"Origin": "https://malicious-site.com"})
        assert bad_resp.status_code == 200
        assert "access-control-allow-origin" not in bad_resp.headers
