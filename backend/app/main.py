import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import init_db
from app.services.engine_service import EngineDataService
from app.services.inference import ModelInferenceService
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

# CORS Middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
