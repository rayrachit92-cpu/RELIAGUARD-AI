import os
import numpy as np
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import init_db
from app.services.engine_service import EngineDataService
from app.services.inference import ModelInferenceService
from app.services.sensor_integrity import calibrate_sensor_integrity
from app.ml.dataset import SELECTED_SENSORS, WINDOW_LEN, scale_features
from app.api import endpoints

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB
    init_db()
    
    # Initialize Engine Service and ML Inference Service
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_dir = os.path.join(base_dir, "..", "data", "C-MAPSS")
    artifacts_dir = os.path.join(base_dir, "artifacts")
    
    inf_service = ModelInferenceService(artifacts_dir=artifacts_dir)
    eng_service = EngineDataService(data_dir=data_dir, scaler=inf_service.scaler)

    # Calibrate per-sensor noise and drift bands from the existing clean
    # 20-engine calibration split, using the same training-set scaler.
    try:
        calibration_ids = sorted(int(v) for v in eng_service.train_df["engine_id"].unique())[-20:]
        calibration_windows = []
        for engine_id in calibration_ids:
            group = eng_service.train_df[eng_service.train_df["engine_id"] == engine_id].sort_values("cycle")
            scaled = scale_features(group, inf_service.scaler)[SELECTED_SENSORS].to_numpy(dtype="float32")
            for end in range(WINDOW_LEN, len(scaled) + 1, 5):
                calibration_windows.append(scaled[end - WINDOW_LEN:end])
        inf_service.integrity_calibration = calibrate_sensor_integrity(
            np.stack(calibration_windows), SELECTED_SENSORS
        )
    except Exception as error:
        # Retain API availability; compute_sensor_integrity has a conservative
        # fallback for deployments that cannot load the calibration split.
        inf_service.integrity_calibration = None
        print(f"Sensor integrity calibration unavailable: {error}")
    
    endpoints.inference_service = inf_service
    endpoints.engine_service = eng_service
    print("RELIAGUARD AI services initialized.")
    yield

app = FastAPI(
    title="RELIAGUARD AI Backend API",
    description="Reliability-Gated Predictive Maintenance Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# Determine allowed origins from environment variable CORS_ORIGINS
def get_allowed_origins() -> list:
    # Always include standard local frontend development origins
    default_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    cors_env = os.getenv("CORS_ORIGINS", "").strip()
    origins = list(default_origins)
    
    if cors_env:
        # Comma-separated parsing with whitespace trimming and trailing slash removal
        for origin in cors_env.split(","):
            cleaned = origin.strip().rstrip("/")
            if cleaned and cleaned != "*" and cleaned not in origins:
                origins.append(cleaned)
                
    return origins

allowed_origins = get_allowed_origins()
print(f"[CORS] Configured allowed origins: {allowed_origins}")

# CORS Middleware for React frontend (Vercel & Localhost)
# Never combine allow_credentials=True with wildcard allow_origins=["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=600,
)

app.include_router(endpoints.router, prefix="/api")

@app.get("/")
def root():
    return {
        "platform": "RELIAGUARD AI",
        "description": "Reliability-Gated Predictive Maintenance Using Sensor Integrity and Uncertainty-Aware RUL Estimation",
        "status": "online",
        "docs_url": "/docs"
    }
