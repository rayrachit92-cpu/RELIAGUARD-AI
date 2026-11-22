# RELIAGUARD AI
### Reliability-Gated Predictive Maintenance Using Sensor Integrity and Uncertainty-Aware Remaining Useful Life Estimation

![Platform Status](https://img.shields.io/badge/Status-Production%20Ready-00f2fe)
![Dataset](https://img.shields.io/badge/Dataset-NASA%20C--MAPSS%20FD001-38bdf8)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20PyTorch-10b981)
![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Three.js%20%7C%20Tailwind-6366f1)
![Tests](https://img.shields.io/badge/Tests-100%25%20Passing-emerald)

---

## 1. Executive Summary

**RELIAGUARD AI** is an advanced academic research and industrial-grade predictive maintenance platform for commercial turbofan aero-engines. Developed using the NASA C-MAPSS FD001 benchmark dataset, the platform resolves a fundamental limitation of modern deep learning prognostics: **uncalibrated overconfidence under sensor degradation**.

In high-stakes aerospace operations, when physical transducers fail (due to thermocouple drift, stuck-at ADC faults, or excessive high-frequency noise), standard neural networks continue to output confident Remaining Useful Life (RUL) estimates, creating catastrophic safety risks. 

RELIAGUARD AI introduces a **Tri-State Reliability Decision Gate** that enforces an operational firewall:
- **ESTIMATE (Green):** Sensor integrity verified ($S \ge \tau_h$), epistemic uncertainty bounded ($w \le w_{\max}$), and RUL above critical threshold ($ŷ_{\text{lower}} \ge r_{\text{crit}}$). Full RUL and calibrated 90% conformal interval released for flight planning.
- **INSPECT (Amber):** Marginal sensor integrity ($\tau_l \le S < \tau_h$) or elevated epistemic uncertainty ($w > w_{\max}$). Issues line maintenance advisory for borescope inspection.
- **ABSTAIN (Red):** Severe sensor compromise ($S < \tau_l$). **Operational RUL is completely withheld** to prevent false decisions; grounds turbine for transducer recalibration.

---

## 2. Visual Identity & Interface Architecture

The platform's interface is designed as an aerospace cockpit and flight line engineering monitoring platform:
- **Central Metallic 3D Turbofan Engine:** Realistic Three.js canvas featuring titanium fan blades, compressor stages, and animated electric-cyan HUD targeting rings.
- **Deep Midnight Navy & Charcoal Panels:** Glassmorphic translucent cards (`#050811`, `#090f1d`) with fine cyan borders and glow accents.
- **Circular Sensor Integrity Gauge:** Custom 270° radial cyan arc displaying composite sensor health.
- **Interactive Multi-Sensor Telemetry Charts:** Glowing cyan area and line curves with hover inspection across flight cycles.
- **Tri-State Reliability Gate Cards:** Dedicated visual decision presentation with clear reason trace and protocol recommendations.
- **Guided 7-Step Research Progression:** Step-by-step pipeline tracker from engine selection to decision explanation.

---

## 3. Complete 12-Page Navigation Structure

Every navigation link in the collapsible sidebar is functional and powered by live backend APIs:

1. **Overview Dashboard:** Central cockpit inspired by aerospace monitoring HUDs, featuring the 3D rotating turbofan, primary indicators, telemetry matrix, and gate card.
2. **Engine Monitoring:** Interactive cycle explorer across all 14 informative sensors, comparing raw engineering units vs Min-Max scaled values against ground truth RUL.
3. **Sensor Integrity:** Deep breakdown of the four research checks (Missing, Noise, Drift, Stuck-at) across all 14 sensors with diagnostic warning flags.
4. **RUL Prediction:** Point predictions with 30-pass Monte Carlo Dropout distributions and 90% conformal prediction intervals for Ridge, LSTM, and GRU.
5. **Reliability Decision Gate:** Interactive gate flowchart with live adjustable threshold sliders ($\tau_l, \tau_h, w_{\max}, r_{\text{crit}}$) and condition triggers.
6. **Fault Simulation Lab:** Synthetic benchmark fault injector testing Gaussian noise, linear drift, stuck-at, and sample dropouts with before/after delta analysis.
7. **LSTM vs GRU Comparison:** Educational gate diagrams (Forget/Input/Output vs Update/Reset), parameter counts, and reported peer-reviewed clean & gated benchmark tables.
8. **Model Performance:** Formal research evaluation comparing RMSE, PHM08 asymmetric prognostics score, PICP coverage, and risk-coverage tradeoff curves.
9. **Analytics:** Fleet-level statistics showing gate decision distributions and sensor health histograms across the 100 test engines.
10. **Reports:** Exportable SQL audit trail logs, CSV download, and executive research summary.
11. **Methodology:** Interactive 8-stage research pipeline explaining each mathematical step from raw C-MAPSS to gate cutoff.
12. **About Project:** Academic citations, dataset specifications, and mandatory scientific honesty disclaimers.

---

## 4. Research Methodology & Formulation

### 4.1. NASA C-MAPSS FD001 Dataset Specifications
- **Operating Conditions:** Sea level (single operating condition).
- **Fault Mode:** High-Pressure Compressor (HPC) degradation.
- **Fleet:** 100 training engines (run to failure) and 100 test engines (truncated trajectories with known final RUL).
- **Sensors:** 21 original sensors. 7 low-variance/constant sensors removed (`s1, s5, s6, s10, s16, s18, s19`).
- **14 Selected Informative Sensors:** `s2, s3, s4, s7, s8, s9, s11, s12, s13, s14, s15, s17, s20, s21`.
- **RUL Clipping:** Piecewise linear target capped at $RUL_{\max} = 125$ cycles.
- **Window Length:** $W = 30$ operating cycles.

### 4.2. Four-Fold Sensor Integrity Checks
For each sensor $j \in \{1, \dots, 14\}$ in an observation window of length $W=30$:
1. **Missing Data Score ($S_{\text{missing}}$):**
   $$S_{\text{missing}, j} = 1 - \frac{N_{\text{missing}}}{W}$$
2. **High-Frequency Noise Score ($S_{\text{noise}}$):**
   Evaluates successive difference standard deviation relative to nominal noise:
   $$r = \frac{\text{std}(\Delta x)}{\sigma_j^{\text{nom}} \sqrt{2} + \epsilon}, \quad S_{\text{noise}, j} = \exp(-0.5 \cdot \max(0, r - 1.0))$$
3. **Cross-Sensor Consistency & Drift ($S_{\text{cross}}$):**
   Detects correlation sign divergence among strongly correlated sensor pairs ($|\rho_{jk}| \ge 0.75$) and uncharacteristic second-half unilateral drift:
   $$S_{\text{cross}, j} = \max(0.0, 1.0 - \sum \text{penalties})$$
4. **Stuck-At Fault Score ($S_{\text{stuck}}$):**
   Penalizes frozen ADC readings where consecutive transitions exhibit identical values:
   $$S_{\text{stuck}, j} = \max\left(0.0, 1.0 - \frac{N_{\text{zero\_diff}}}{W - 1}\right)$$

- **Per-Sensor Composite Score:** $S_j = \min(S_{\text{missing}, j}, S_{\text{noise}, j}, S_{\text{cross}, j}, S_{\text{stuck}, j})$
- **Window Overall Integrity Score:** $S = \frac{1}{14} \sum_{j=1}^{14} S_j \in [0.0, 1.0]$

### 4.3. Recurrent Deep Architectures & Uncertainty
- **LSTM Predictor:** 2 LSTM layers (hidden dimension 64, dropout 0.20) + dense linear output layer.
- **GRU Predictor:** 2 GRU layers (hidden dimension 64, dropout 0.20) + dense linear output layer.
- **Ridge Regression:** $L_2$-regularized linear baseline on flattened $(30 \times 14 = 420)$ windows.
- **Monte Carlo Dropout:** Dropout remains enabled during inference. 30 stochastic forward passes compute predictive mean $\hat{y}$ and epistemic uncertainty $\hat{\sigma}$.
- **Conformal Prediction:** Non-conformity calibration on holdout engines with target significance $\alpha = 0.10$ produces mathematically guaranteed 90% prediction intervals:
  $$\mathcal{C}(X) = [\hat{y} - q_{0.90} \cdot \hat{\sigma}, \quad \hat{y} + q_{0.90} \cdot \hat{\sigma}]$$

---

## 5. Reported Experimental Benchmark Results

| Metric | LSTM (Clean) | GRU (Clean) | Ridge (Clean) | LSTM + Gate | GRU + Gate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **RMSE (Cycles)** | **13.09** | 13.58 | 19.45 | **14.52** | 15.12 |
| **PHM08 Score** | **284.82** | 334.68 | 512.30 | **278.06** | 330.09 |
| **PICP (90% Target)** | 0.89 | **0.92** | 0.84 | 0.875 | **0.90** |
| **Coverage Rate** | 1.00 | 1.00 | 1.00 | 0.80 | 0.80 |

*Note: These are aggregate research benchmark evaluations across the 100 test turbofans, verified with distinct checkpoints.*

---

## 6. Project Directory Structure

```
RELIAGUARD-AI/
├── frontend/
│   ├── src/
│   │   ├── components/       # Turbofan3D, CircularGauge, ReliabilityCard, MetricCard, etc.
│   │   ├── pages/            # All 12 pages
│   │   ├── services/         # TypeScript API service layer
│   │   └── styles/           # Tailwind CSS & aerospace tokens
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── backend/
│   ├── app/
│   │   ├── api/              # FastAPI endpoints
│   │   ├── core/             # Configuration & logging
│   │   ├── database/         # SQLAlchemy SQLite/PostgreSQL models
│   │   ├── ml/               # PyTorch models, dataset pipelines, train.py
│   │   ├── services/         # Inference, Integrity, Simulation, Gate
│   │   └── main.py           # FastAPI entrypoint & lifespan
│   ├── artifacts/            # Model checkpoints, scalers, conformal calibrations
│   ├── tests/                # Pytest unit & integration test suite
│   └── requirements.txt
│
├── data/
│   └── C-MAPSS/              # train_FD001.txt, test_FD001.txt, RUL_FD001.txt
├── docs/                     # Architecture & research documentation
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 7. macOS Setup & Startup Instructions

### Prerequisites
- macOS (Apple Silicon or Intel)
- Python 3.11+
- Node.js 18+ and npm

### 7.1. Quick Start Commands

#### 1. Start the FastAPI Backend
Open a terminal in the project directory:
```bash
# Activate virtual environment
source venv/bin/activate

# Launch FastAPI backend with uvicorn
PYTHONPATH=backend uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
The backend API and Swagger interactive documentation will be available at:
`http://127.0.0.1:8000/docs`

#### 2. Start the React Frontend
Open a second terminal in the project directory:
```bash
cd frontend
npm run dev
```
Open your browser and navigate to:
`http://localhost:5173`

---

## 8. Verified Test Suite Results

Run backend automated verification anytime:
```bash
PYTHONPATH=backend ./venv/bin/pytest backend/tests/test_backend.py -v
```

Verified test coverage:
- `test_health`: API online status, dataset verification, selected sensors count (14).
- `test_dataset_info_and_engines`: 100 test engines listing and metadata integrity.
- `test_engine_history_and_window`: 30-cycle observation window extraction.
- `test_sensor_integrity_clean_and_corrupt`: Clean vs stuck-at/noise/drift differentiation.
- `test_reliability_gate_three_decisions`: Controlled verification of ESTIMATE, INSPECT, and ABSTAIN.
- `test_lstm_and_gru_models_are_separate`: Checkpoint verification confirming independent weights and parameter sizes.
- `test_prediction_endpoints`: 30 MC Dropout passes, conformal intervals, and model comparison.
- `test_fault_simulation`: Synthetic corruption injection delta calculation.
- `test_performance_and_analytics`: Benchmark metrics and risk-coverage curve endpoints.
- `frontend_production_build`: Clean `npm run build` compilation without TypeScript warnings.
