import os
import pytest
import numpy as np
import torch
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.services.inference import ModelInferenceService
from app.services.engine_service import EngineDataService
from app.services.sensor_integrity import compute_sensor_integrity
from app.services.fault_simulation import inject_fault
from app.services.reliability_gate import evaluate_reliability_gate
from app.ml.dataset import SELECTED_SENSORS
from app.api import endpoints
from app.database.connection import Base, get_db

client = TestClient(app)

@pytest.fixture(autouse=True)
def isolate_analysis_database():
    """Keep API tests from writing assessment rows into the user's local DB."""
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    TestSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.pop(get_db, None)
    test_engine.dispose()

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

def test_engine_specific_windows_and_predictions_for_five_engines(monkeypatch):
    """Trace five selected IDs through dataset windows, API and model input."""
    engine_ids = [1, 2, 10, 25, 50]
    with TestClient(app) as tc:
        service = endpoints.engine_service
        inference = endpoints.inference_service
        assert service is not None and inference is not None

        real_predict = inference.predict_window
        model_inputs = []

        def capture_model_input(window, model_name="LSTM", n_mc_passes=30):
            model_inputs.append(np.array(window, copy=True))
            return real_predict(window, model_name=model_name, n_mc_passes=n_mc_passes)

        monkeypatch.setattr(inference, "predict_window", capture_model_input)
        seen_windows = []
        responses = []
        engine_ids_in_dataset_order = sorted(int(v) for v in service.test_df["engine_id"].unique())

        for engine_id in engine_ids:
            history_resp = tc.get(f"/api/engines/{engine_id}/history")
            window_resp = tc.get(f"/api/engines/{engine_id}/window")
            assert history_resp.status_code == window_resp.status_code == 200
            history = history_resp.json()
            window_json = window_resp.json()
            expected = service.get_window_data(engine_id=engine_id)

            assert history["engine_id"] == window_json["engine_id"] == engine_id
            assert history["total_cycles"] == int(service.test_df[service.test_df.engine_id == engine_id].cycle.max())
            assert window_json["end_cycle"] == history["cycles"][-1]
            assert window_json["raw_samples"]["s3"][-1] == history["raw_sensors"]["s3"][-1]
            seen_windows.append(expected["raw_matrix"].copy())

            integrity = tc.post("/api/integrity/calculate", json={"engine_id": engine_id})
            assert integrity.status_code == 200
            integrity_result = integrity.json()
            expected_rul_index = engine_ids_in_dataset_order.index(engine_id)
            for model_name in ["LSTM", "GRU", "Ridge"]:
                prediction = tc.post("/api/predict/rul", json={"engine_id": engine_id, "model_name": model_name})
                assert prediction.status_code == 200
                result = prediction.json()
                assert result["engine_id"] == engine_id
                assert result["end_cycle"] == expected["end_cycle"]
                assert result["ground_truth_rul"] == float(service.test_ruls[expected_rul_index])
                assert result["prediction"]["model"].upper() == model_name.upper()
                assert len(result["prediction"]["mc_passes"]) == (30 if model_name != "Ridge" else 1)
                for field in ["overall_score", "overall_percentage", "sensor_scores", "component_scores", "fault_flags"]:
                    assert result["integrity"][field] == integrity_result[field]
                # Every model route must consume the selected engine's exact scaled window.
                assert np.array_equal(model_inputs[-1], expected["scaled_matrix"])
                recalculated_gate = evaluate_reliability_gate(
                    integrity_score=result["integrity"]["overall_score"],
                    predicted_rul=result["prediction"]["predicted_rul"],
                    lower_bound=result["prediction"]["conformal_interval"]["lower"],
                    upper_bound=result["prediction"]["conformal_interval"]["upper"],
                    interval_width=result["prediction"]["conformal_interval"]["width"],
                    uncertainty=result["prediction"]["uncertainty"],
                    critical_sensor_fault=result["integrity"]["has_critical_sensor_fault"],
                    warning_sensor_count=result["integrity"]["warning_sensor_count"],
                )
                assert result["gate"]["decision"] == recalculated_gate["decision"]

            comparison = tc.post("/api/predict/compare", json={"engine_id": engine_id})
            assert comparison.status_code == 200
            comparison_result = comparison.json()
            assert comparison_result["engine_id"] == engine_id
            assert set(comparison_result["models"]) == {"LSTM", "GRU", "Ridge"}
            for model_input in model_inputs[-3:]:
                assert np.array_equal(model_input, expected["scaled_matrix"])
            responses.append(engine_id)

        # The test windows are distinct, while prediction outcomes are allowed to coincide.
        assert len({window.tobytes() for window in seen_windows}) == len(engine_ids)
        assert responses == engine_ids
        saved = tc.get("/api/history")
        assert saved.status_code == 200
        saved_pairs = {(record["engine_id"], record["model_name"]) for record in saved.json()}
        assert all((engine_id, model_name) in saved_pairs for engine_id in engine_ids for model_name in ["LSTM", "GRU", "Ridge"])

        # Fault simulations also return and use the requested engine's clean trajectory.
        for engine_id in [2, 25]:
            expected = service.get_window_data(engine_id=engine_id)
            sim = tc.post("/api/fault/simulate", json={
                "engine_id": engine_id,
                "sensor_name": "s3",
                "fault_type": "stuck_at",
                "severity": "medium",
                "model_name": "Ridge",
            })
            assert sim.status_code == 200
            data = sim.json()
            assert data["engine_id"] == engine_id
            assert np.allclose(data["clean"]["series"], expected["scaled_matrix"][:, SELECTED_SENSORS.index("s3")])
            assert np.array_equal(model_inputs[-2], expected["scaled_matrix"])
            assert not np.array_equal(model_inputs[-1], expected["scaled_matrix"])

def test_test_rul_mapping_uses_engine_ids_not_id_as_list_offset():
    """RUL file rows map to sorted test trajectories, even with non-contiguous IDs."""
    import pandas as pd

    service = object.__new__(EngineDataService)
    service.data_dir = ""
    service.scaler = None
    service.train_df = None
    service.test_df = pd.DataFrame({
        "engine_id": [10] * 30 + [30] * 30,
        "cycle": list(range(1, 31)) * 2,
        **{sensor: list(np.linspace(0, 1, 30)) + list(np.linspace(2, 3, 30)) for sensor in SELECTED_SENSORS},
    })
    service.test_ruls = np.array([7.0, 11.0])
    service.test_rul_by_engine = EngineDataService.map_test_rul_by_engine(service.test_df, service.test_ruls)

    assert service.get_window_data(10, end_cycle=30)["ground_truth_rul"] == 7.0
    assert service.get_window_data(30, end_cycle=30)["ground_truth_rul"] == 11.0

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
