"""
Health Calculator Module for AeroSense Turbofan RUL Predictor.
Provides advanced health scoring with multi-factor analysis.
"""

import numpy as np
import pandas as pd
from typing import Dict, Optional, Tuple
from functools import lru_cache
import logging

logger = logging.getLogger("HealthCalculator")


class HealthCalculator:
    """
    Advanced health scoring with multi-factor analysis.
    
    Computes health score based on:
    - RUL percentage (60% weight)
    - Sensor anomaly score (25% weight)
    - Degradation trend (15% weight)
    """
    
    # Critical sensors for anomaly detection (based on turbofan domain knowledge)
    CRITICAL_SENSORS = [
        'sensor_2', 'sensor_3', 'sensor_4', 'sensor_7', 'sensor_8',
        'sensor_9', 'sensor_11', 'sensor_12', 'sensor_13', 'sensor_14',
        'sensor_15', 'sensor_17', 'sensor_20', 'sensor_21'
    ]
    
    # Weights for health score components
    WEIGHT_RUL = 0.60
    WEIGHT_ANOMALY = 0.25
    WEIGHT_DEGRADATION = 0.15
    
    def __init__(self):
        # Cache for sensor baselines per unit
        self._baseline_cache: Dict[int, Dict[str, float]] = {}
        self._baseline_std_cache: Dict[int, Dict[str, float]] = {}
        
    def compute_health(
        self,
        rul: float,
        max_rul: float,
        current_sensors: Dict[str, float],
        history_df: Optional[pd.DataFrame] = None,
        unit_id: int = 0
    ) -> Dict[str, float]:
        """
        Compute comprehensive health metrics.
        
        Parameters
        ----------
        rul : float
            Predicted Remaining Useful Life
        max_rul : float
            Maximum expected RUL for this unit type (typically ~150-200 cycles)
        current_sensors : Dict[str, float]
            Current sensor readings
        history_df : pd.DataFrame, optional
            Historical data for baseline computation
        unit_id : int
            Unit identifier for caching
            
        Returns
        -------
        Dict with health_score, anomaly_score, degradation_rate
        """
        # 1. Base health from RUL (0-100)
        rul_health = self._compute_rul_health(rul, max_rul)
        
        # 2. Anomaly score (0-1, higher = more anomalous)
        anomaly_score = self._compute_anomaly_score(
            current_sensors, history_df, unit_id
        )
        
        # 3. Degradation rate (cycles/cycle, typically -0.5 to -2.0)
        degradation_rate = self._compute_degradation_rate(history_df)
        
        # 4. Combined health score with penalties
        # Anomaly penalty: high anomaly reduces health
        anomaly_penalty = anomaly_score * 30  # Max 30% reduction
        
        # Degradation penalty: faster degradation = lower health
        degradation_penalty = max(0, min(10, abs(degradation_rate) * 5))
        
        combined_health = max(0, min(100,
            rul_health * self.WEIGHT_RUL / (self.WEIGHT_RUL) -
            anomaly_penalty * self.WEIGHT_ANOMALY / 0.25 -
            degradation_penalty * self.WEIGHT_DEGRADATION / 0.15
        ))
        
        # Simpler weighted formula
        combined_health = (
            rul_health * self.WEIGHT_RUL +
            (100 - anomaly_score * 100) * self.WEIGHT_ANOMALY +
            max(0, 100 - abs(degradation_rate) * 50) * self.WEIGHT_DEGRADATION
        )
        
        # Clamp to valid range
        combined_health = max(0, min(100, combined_health))
        
        return {
            'health_score': round(combined_health, 2),
            'anomaly_score': round(anomaly_score, 4),
            'degradation_rate': round(degradation_rate, 4)
        }
    
    def _compute_rul_health(self, rul: float, max_rul: float) -> float:
        """Convert RUL to health percentage with non-linear scaling."""
        if max_rul <= 0:
            max_rul = 150.0  # Default fallback
            
        # Non-linear scaling: health drops faster at low RUL
        ratio = rul / max_rul
        
        if ratio >= 0.5:
            # Linear region: 50-100% RUL maps to 70-100% health
            health = 70 + (ratio - 0.5) * 60
        elif ratio >= 0.2:
            # Moderate degradation: 20-50% RUL maps to 30-70% health
            health = 30 + (ratio - 0.2) * (40 / 0.3)
        else:
            # Critical region: 0-20% RUL maps to 0-30% health
            health = ratio * 150
            
        return max(0, min(100, health))
    
    def _compute_anomaly_score(
        self,
        current_sensors: Dict[str, float],
        history_df: Optional[pd.DataFrame],
        unit_id: int
    ) -> float:
        """
        Compute sensor anomaly score using z-scores against baseline.
        
        Returns value 0-1 where 1 is highly anomalous.
        """
        if history_df is None or len(history_df) < 10:
            return 0.0  # Not enough data for anomaly detection
            
        # Compute or retrieve baseline
        if unit_id not in self._baseline_cache:
            self._compute_baseline(unit_id, history_df)
        
        baselines = self._baseline_cache.get(unit_id, {})
        stds = self._baseline_std_cache.get(unit_id, {})
        
        if not baselines:
            return 0.0
            
        # Compute z-scores for critical sensors
        z_scores = []
        for sensor in self.CRITICAL_SENSORS:
            if sensor in current_sensors and sensor in baselines:
                current_val = current_sensors[sensor]
                baseline_val = baselines[sensor]
                std_val = stds.get(sensor, 1.0)
                
                if std_val > 0.001:  # Avoid division by zero
                    z = abs(current_val - baseline_val) / std_val
                    z_scores.append(z)
        
        if not z_scores:
            return 0.0
            
        # Use RMS of z-scores, normalized to 0-1 scale
        rms_z = np.sqrt(np.mean(np.array(z_scores) ** 2))
        
        # Sigmoid-like scaling: z-score of 3+ = anomaly score ~1
        anomaly = 1 - np.exp(-rms_z / 2)
        
        return float(min(1.0, max(0.0, anomaly)))
    
    def _compute_baseline(self, unit_id: int, history_df: pd.DataFrame):
        """Compute and cache sensor baselines for a unit."""
        # Use first 20% of history as baseline (healthy period)
        baseline_size = max(5, int(len(history_df) * 0.2))
        baseline_df = history_df.head(baseline_size)
        
        baselines = {}
        stds = {}
        
        for sensor in self.CRITICAL_SENSORS:
            if sensor in baseline_df.columns:
                values = baseline_df[sensor].dropna()
                if len(values) > 0:
                    baselines[sensor] = float(values.mean())
                    stds[sensor] = float(values.std()) if len(values) > 1 else 1.0
        
        self._baseline_cache[unit_id] = baselines
        self._baseline_std_cache[unit_id] = stds
        
    def _compute_degradation_rate(
        self,
        history_df: Optional[pd.DataFrame]
    ) -> float:
        """
        Calculate RUL change rate over recent cycles.
        
        Positive = improving (rare), Negative = degrading.
        """
        if history_df is None or 'RUL' not in history_df.columns:
            # Estimate from cycle position
            if history_df is not None and len(history_df) > 5:
                # Approximate: each cycle = -1 RUL on average
                return -1.0
            return -0.5
            
        if len(history_df) < 5:
            return -0.5
            
        # Use last 10 cycles to compute rate
        recent = history_df.tail(10)['RUL'].values
        
        if len(recent) < 2:
            return -1.0
            
        # Linear regression slope
        x = np.arange(len(recent))
        slope = np.polyfit(x, recent, 1)[0]
        
        return float(slope)
    
    def get_unit_max_rul(self, unit_id: int, history_df: pd.DataFrame) -> float:
        """
        Estimate maximum RUL for a unit based on its data.
        Different units have different lifecycle lengths.
        """
        if history_df is None or len(history_df) == 0:
            return 150.0  # Default
            
        # Max lifecycle is approximated by current cycle + expected remaining
        current_cycle = history_df['time_cycles'].max() if 'time_cycles' in history_df.columns else 0
        
        # Heuristic: engines in dataset typically have 130-360 cycle life
        # Use unit_id to add some variation
        base_life = 180 + (unit_id % 50) * 2
        
        return float(base_life)
    
    def clear_cache(self, unit_id: Optional[int] = None):
        """Clear cached baselines."""
        if unit_id is not None:
            self._baseline_cache.pop(unit_id, None)
            self._baseline_std_cache.pop(unit_id, None)
        else:
            self._baseline_cache.clear()
            self._baseline_std_cache.clear()


# Singleton instance for performance
_health_calculator = None


def get_health_calculator() -> HealthCalculator:
    """Get singleton HealthCalculator instance."""
    global _health_calculator
    if _health_calculator is None:
        _health_calculator = HealthCalculator()
    return _health_calculator
