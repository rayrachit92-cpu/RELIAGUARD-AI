import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, Float, String, DateTime, Text, JSON
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./reliaguard.db")

# Create engine with proper args for sqlite or postgres
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class AnalysisRecord(Base):
    __tablename__ = "analysis_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    engine_id = Column(Integer, index=True, nullable=False)
    cycle = Column(Integer, nullable=False)
    model_name = Column(String(50), nullable=False)
    predicted_rul = Column(Float, nullable=True)
    ground_truth_rul = Column(Float, nullable=True)
    uncertainty = Column(Float, nullable=True)
    lower_bound = Column(Float, nullable=True)
    upper_bound = Column(Float, nullable=True)
    interval_width = Column(Float, nullable=True)
    integrity_score = Column(Float, nullable=False)
    reliability_decision = Column(String(20), nullable=False) # ESTIMATE, INSPECT, ABSTAIN
    decision_reason = Column(Text, nullable=True)
    fault_type = Column(String(50), default="none")
    fault_severity = Column(String(20), default="none")
    corrupted_sensor = Column(String(20), nullable=True)
    details = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
