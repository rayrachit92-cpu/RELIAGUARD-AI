# Sensor integrity and reliability gate calibration

## Sensor integrity reference bands

The production service derives independent noise and drift limits for each of the 14 selected FD001 sensors. It uses naturally varying 30-cycle windows from training engines 81–100, sampled every five cycles and transformed with the existing training scaler. This held-out calibration subset is not used to alter the fitted model or its research calculations.

For each sensor, the 90th percentile of clean-window first-difference standard deviation and first-half/second-half mean displacement defines the warning boundary. The fault boundary is the larger of the corresponding 99th percentile and 1.5 times the warning boundary. Metrics below the warning boundary score 1; scores decrease through the warning band and decline more sharply beyond the fault boundary. Missingness, direction conflicts against strong training correlations, and sustained stuck-at runs are evaluated separately. The composite remains the weakest component score, so a strong average cannot hide a severe individual quality failure.

Statuses are HEALTHY at 0.85 or above, WARNING from 0.50 through 0.8499, and FAULT below 0.50. A stuck-at fault requires at least eight consecutive repeated transitions or 30% of transitions in the observed window, whichever is larger. This avoids treating scattered quantized repeats as a sensor freeze.

## Gate interval-width limit

The interval-width limit `w_max` is 58.11 cycles, the empirical 95th percentile from 791 conformal interval widths calculated on clean windows from the same 20 calibration engines using the default Ridge benchmark. The prior 35-cycle limit was below the clean calibration median (54.48 cycles), causing routine clean inputs to enter INSPECT solely on interval width. The lower and upper integrity thresholds (0.70 and 0.85) and critical RUL horizon (15 cycles) are unchanged.

The gate still requires all configured release conditions: engine integrity at least `tau_h`, no critical sensor fault or WARNING sensor, interval width within `w_max`, and lower prediction bound at or above `r_crit`. It abstains for integrity below `tau_l`, a critical sensor fault, or invalid prediction output. These are dataset-specific research calibration values, not aircraft maintenance limits.
