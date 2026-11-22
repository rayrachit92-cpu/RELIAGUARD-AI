# RELIAGUARD AI: System Architecture & Research Specifications

## 1. Data Ingestion Pipeline (NASA C-MAPSS FD001)

Turbofan run-to-failure records from FD001 are parsed into 26 space-separated columns:
- `engine_id` (1 to 100)
- `cycle` (operational flight cycles)
- `op_setting_1`, `op_setting_2`, `op_setting_3`
- `s1` to `s21` (transducer telemetry)

### Feature Selection
Low variance sensors with negligible information gain (`s1, s5, s6, s10, s16, s18, s19`) are eliminated. The 14 retained sensors represent:
1. `s2`: LPC Outlet Temperature (°R)
2. `s3`: HPC Outlet Temperature (°R)
3. `s4`: LPT Outlet Temperature (°R)
4. `s7`: HPC Outlet Pressure (psia)
5. `s8`: Physical Fan Speed (rpm)
6. `s9`: Physical Core Speed (rpm)
7. `s11`: HPC Static Pressure (psia)
8. `s12`: Fuel Flow Ratio (pps/psia)
9. `s13`: Corrected Fan Speed (rpm)
10. `s14`: Corrected Core Speed (rpm)
11. `s15`: Bypass Ratio
12. `s17`: Bleed Enthalpy (BTU/lbm)
13. `s20`: HPT Bleed Flow (lbm/s)
14. `s21`: LPT Bleed Flow (lbm/s)

## 2. Sensor Integrity Calculation Engine

Evaluates each 30-cycle observation window $X \in \mathbb{R}^{30 \times 14}$ across four orthogonal checks:
1. **Missing Samples:** Fraction of dropped values.
2. **High-Frequency Noise:** Successive difference variance ratio against nominal baseline.
3. **Cross-Sensor Consistency & Drift:** Pearson correlation sign alignment with physically coupled partners ($|\rho| \ge 0.75$) and second-half drift detection.
4. **Stuck-at Faults:** Low standard deviation / repeated frozen ADC transitions over 8+ cycles.

## 3. Uncertainty-Aware Neural Inference

### Architectures
- **LSTM:** 2-layer, 64 hidden units, 0.2 dropout, linear scalar output (~54,000 parameters).
- **GRU:** 2-layer, 64 hidden units, 0.2 dropout, linear scalar output (~41,000 parameters).
- **Ridge:** Linear baseline on flattened $30 \times 14 = 420$ input space.

### Epistemic Uncertainty via MC Dropout
30 stochastic forward passes with dropout active at inference:
$$\mu = \frac{1}{30} \sum_{i=1}^{30} \hat{y}^{(i)}, \quad \sigma = \sqrt{\frac{1}{30} \sum_{i=1}^{30} (\hat{y}^{(i)} - \mu)^2}$$

### Conformal Prediction Calibration
Calibrated on 20 holdout training engines at target significance level $\alpha = 0.10$:
$$q_{0.90} = \text{Quantile}_{0.90}\left(\frac{|y_i - \hat{y}_i|}{\max(\sigma_i, 1.0)}\right)$$
$$\text{Interval} = [\mu - q_{0.90} \cdot \sigma, \quad \mu + q_{0.90} \cdot \sigma]$$

## 4. Reliability Gate Policy

Enforces operational safety:
- **ABSTAIN:** $S < \tau_l$ (Default $\tau_l = 0.70$). Operational RUL is withheld.
- **INSPECT:** $S \ge \tau_l$ AND ($S < \tau_h$ OR $w > w_{\max}$ OR $\hat{y}_{\text{lower}} < r_{\text{crit}}$).
- **ESTIMATE:** All criteria satisfied. Operational RUL released with 90% confidence interval.
