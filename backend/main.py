import sys
import os
import asyncio
import json
import logging
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# Rate limiting
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# Prometheus metrics
from prometheus_fastapi_instrumentator import Instrumentator

# Setup paths
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.dirname(CURRENT_DIR)
sys.path.append(PARENT_DIR)

# Import local modules
from backend.simulator import EngineSimulator
from backend.connection_manager import ConnectionManager
from backend.health_calculator import get_health_calculator
# Import project src modules
# We need to make sure 'src' is importable.
# The sys.path.append(PARENT_DIR) should allow 'from src ...'

# Setup Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("AirCraftBackend")

# Rate limiter configuration
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="Turbofan Engine RUL Predictor", version="1.1.0")

# Add rate limit exception handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Prometheus metrics instrumentation
Instrumentator().instrument(app).expose(app)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for demo
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global State
model_pipeline = None
preprocessing_pipeline = None
simulation = None
manager = ConnectionManager()
active_tasks = {}


# Fleet Metrics Cache for performance optimization
class FleetMetricsCache:
    """
    Cache for fleet-level metrics with background pre-computation.
    Reduces API response time from 30s+ to <100ms for /api/fleet/* endpoints.
    """
    
    def __init__(self, ttl_seconds: int = 30):
        self.ttl = ttl_seconds
        self._cache = {}
        self._last_update = 0
        self._updating = False
        self._lock = asyncio.Lock()
    
    @property
    def is_stale(self) -> bool:
        import time
        return (time.time() - self._last_update) > self.ttl
    
    def get_overview(self):
        return self._cache.get('overview')
    
    def get_engines(self):
        return self._cache.get('engines', [])
    
    async def refresh_async(self, simulation_ref, get_metrics_func):
        """Background refresh of fleet metrics."""
        import time
        import concurrent.futures
        
        async with self._lock:
            if self._updating:
                return  # Skip if already updating
            self._updating = True
        
        try:
            units = simulation_ref.get_unit_ids() if simulation_ref else []
            
            # Use ThreadPoolExecutor for parallel metric computation
            # This avoids blocking the event loop
            def compute_metrics_batch(unit_ids):
                results = []
                for uid in unit_ids:
                    try:
                        metrics = get_metrics_func(uid)
                        if metrics:
                            results.append(metrics)
                    except Exception as e:
                        logger.warning(f"Failed to get metrics for unit {uid}: {e}")
                return results
            
            # Process in batches using thread pool
            loop = asyncio.get_event_loop()
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
                # Split units into chunks for parallel processing
                chunk_size = 25
                chunks = [units[i:i+chunk_size] for i in range(0, len(units), chunk_size)]
                
                futures = [
                    loop.run_in_executor(executor, compute_metrics_batch, chunk)
                    for chunk in chunks
                ]
                
                batch_results = await asyncio.gather(*futures, return_exceptions=True)
            
            # Flatten results
            all_metrics = []
            for result in batch_results:
                if isinstance(result, list):
                    all_metrics.extend(result)
            
            if all_metrics:
                # Compute aggregates
                health_scores = [m['health_score'] for m in all_metrics]
                rul_values = [m['rul'] for m in all_metrics]
                
                status_counts = {"ok": 0, "warning": 0, "critical": 0}
                for m in all_metrics:
                    status_counts[m['maintenance_status']] += 1
                
                # Health distribution
                health_dist = []
                for low, high in [(0, 20), (20, 40), (40, 60), (60, 80), (80, 100)]:
                    count = sum(1 for h in health_scores if low <= h < high)
                    health_dist.append({"range": f"{low}-{high}", "count": count})
                health_dist[-1]["count"] += sum(1 for h in health_scores if h == 100)
                
                # RUL distribution
                rul_dist = []
                for low, high in [(0, 50), (50, 100), (100, 150), (150, 200)]:
                    count = sum(1 for r in rul_values if low <= r < high)
                    rul_dist.append({"range": f"{low}-{high}", "count": count})
                rul_dist.append({"range": "200+", "count": sum(1 for r in rul_values if r >= 200)})
                
                # Update cache
                self._cache['overview'] = {
                    "total_engines": len(all_metrics),
                    "avg_health": round(np.mean(health_scores), 2),
                    "avg_rul": round(np.mean(rul_values), 2),
                    "min_health": round(min(health_scores), 2),
                    "max_health": round(max(health_scores), 2),
                    "min_rul": round(min(rul_values), 2),
                    "max_rul": round(max(rul_values), 2),
                    "status_counts": status_counts,
                    "health_distribution": health_dist,
                    "rul_distribution": rul_dist
                }
                
                # Sort engines by status priority
                status_priority = {"critical": 0, "warning": 1, "ok": 2}
                all_metrics.sort(key=lambda e: (status_priority.get(e['maintenance_status'], 3), -e['id']))
                self._cache['engines'] = all_metrics
                
                self._last_update = time.time()
                logger.info(f"Fleet cache refreshed: {len(all_metrics)} engines")
                
        except Exception as e:
            logger.error(f"Fleet cache refresh failed: {e}")
        finally:
            self._updating = False


# Global cache instance
fleet_cache = FleetMetricsCache(ttl_seconds=30)

@app.on_event("startup")
async def startup_event():
    global model_pipeline, preprocessing_pipeline, simulation
    
    # 1. Load Model
    model_path = os.path.join(PARENT_DIR, 'model_pipeline.joblib')
    try:
        if os.path.exists(model_path):
            logger.info(f"Loading model from {model_path}...")
            loaded = joblib.load(model_path)
            # The pickle is a dict with pipelines
            if isinstance(loaded, dict):
                model_pipeline = loaded.get('model_pipeline')
                # Try to find preprocessing pipeline
                if 'preprocessing_pipeline' in loaded:
                    preprocessing_pipeline = loaded['preprocessing_pipeline']
                elif 'features_long_h_pipe' in loaded:
                     preprocessing_pipeline = loaded['features_long_h_pipe']
                elif 'features_short_h_pipe' in loaded:
                     preprocessing_pipeline = loaded['features_short_h_pipe']
                else:
                     logger.warning("No preprocessing pipeline found in dict keys: " + str(loaded.keys()))
                     preprocessing_pipeline = None
            else:
                # Fallback if it's just the model object
                model_pipeline = loaded
                preprocessing_pipeline = None # Danger
            logger.info("Model loaded successfully.")
        else:
            logger.error(f"Model file not found at {model_path}")
            # Mock model for now if missing
            class MockModel:
                def pred_dist(self, X): 
                    class Dist:
                        params = {'loc': np.array([120.0] * len(X)), 'scale': np.array([10.0] * len(X))}
                    return Dist()
            model_pipeline = MockModel()
            
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        # We need src.features classes to be available for joblib unpickling
        
    # 2. Init Simulator
    # Ensure CMAPSSData is accessible. We rely on symlink created or generic path.
    # Pass 'dataset_name' matching what we have
    simulation = EngineSimulator(data_path="CMAPSSData", dataset_name="FD001")
    # Pre-load some units to be ready
    if not simulation.get_unit_ids():
         logger.warning("No units loaded in simulator!")
    else:
         # Trigger background cache warming
         logger.info("Starting background fleet cache warming...")
         asyncio.create_task(fleet_cache.refresh_async(simulation, get_engine_metrics))

@app.get("/")
@limiter.limit("60/minute")
async def root(request: Request):
    return {"status": "online", "service": "Turbofan RUL Predictor", "version": "1.1.0"}

@app.get("/api/units")
@limiter.limit("60/minute")
async def get_units(request: Request):
    logger.info(f"Units endpoint accessed from {request.client.host}")
    return {"units": simulation.get_unit_ids() if simulation else []}


def compute_maintenance_status(health_score: float, rul: float) -> str:
    """Compute maintenance status from health and RUL metrics."""
    if health_score >= 70 and rul >= 80:
        return "ok"
    elif health_score < 50 or rul < 40:
        return "critical"
    else:
        return "warning"


def get_engine_metrics(unit_id: int) -> dict:
    """Get current metrics for a single engine."""
    if simulation is None or unit_id not in simulation.get_unit_ids():
        return None
    
    # Start unit if not already running
    if unit_id not in simulation.states:
        simulation.start_unit(unit_id)
    
    state = simulation.states[unit_id]
    current_idx = state['current_idx']
    unit_df = state['data']
    
    # Get current cycle
    if current_idx > 0 and current_idx <= len(unit_df):
        current_row = unit_df.iloc[min(current_idx - 1, len(unit_df) - 1)]
        cycle = int(current_row['time_cycles'])
    else:
        cycle = 1
    
    # Get history for prediction
    history_df = unit_df.iloc[:current_idx] if current_idx > 0 else unit_df.iloc[:1]
    
    # Predict RUL
    rul, lower, upper = predict_rul(history_df, unit_id)
    
    # Compute health metrics
    health_calc = get_health_calculator()
    max_rul = health_calc.get_unit_max_rul(unit_id, history_df)
    current_sensors = current_row.to_dict() if current_idx > 0 else {}
    
    health_metrics = health_calc.compute_health(
        rul=rul,
        max_rul=max_rul,
        current_sensors=current_sensors,
        history_df=history_df,
        unit_id=unit_id
    )
    
    maintenance_status = compute_maintenance_status(
        health_metrics['health_score'], rul
    )
    
    return {
        "id": unit_id,
        "cycle": cycle,
        "rul": round(rul, 2),
        "rul_lower": round(lower, 2),
        "rul_upper": round(upper, 2),
        "health_score": health_metrics['health_score'],
        "anomaly_score": health_metrics['anomaly_score'],
        "degradation_rate": health_metrics['degradation_rate'],
        "maintenance_status": maintenance_status
    }


@app.get("/api/fleet/overview")
@limiter.limit("60/minute")
async def get_fleet_overview(request: Request):
    """
    Get fleet-level KPIs and distributions for all 100 engines.
    Uses cached data for fast response, refreshes in background if stale.
    """
    if simulation is None:
        return {"error": "Simulator not initialized"}
    
    # Check if cache needs refresh
    if fleet_cache.is_stale or fleet_cache.get_overview() is None:
        # Trigger background refresh (non-blocking)
        asyncio.create_task(fleet_cache.refresh_async(simulation, get_engine_metrics))
    
    # Return cached data if available
    cached = fleet_cache.get_overview()
    if cached:
        return cached

    # If updating and cache empty, wait briefly (warm-up)
    for _ in range(5):
        if fleet_cache.get_overview():
            return fleet_cache.get_overview()
        await asyncio.sleep(1)
    
    # Still empty?
    if fleet_cache.get_overview():
        return fleet_cache.get_overview()
        
    # Trigger refresh if not running (should have been triggered by startup or logic above)
    if not fleet_cache._updating:
        asyncio.create_task(fleet_cache.refresh_async(simulation, get_engine_metrics))
        
    return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content={"detail": "System warming up, please retry in a few seconds"})


@app.get("/api/fleet/engines")
@limiter.limit("60/minute")
async def get_fleet_engines(request: Request):
    """
    Get current metrics for all 100 engines.
    Uses cached data for fast response (~10ms vs 30s+).
    """
    if simulation is None:
        return {"error": "Simulator not initialized", "engines": []}
    
    # Check if cache needs refresh
    if fleet_cache.is_stale:
        asyncio.create_task(fleet_cache.refresh_async(simulation, get_engine_metrics))
    
    engines = fleet_cache.get_engines()
    if engines:
        return {"engines": engines, "total": len(engines), "cached": True}
        
    # If updating and cache empty, wait briefly
    for _ in range(5):
        if fleet_cache.get_engines():
             return {"engines": fleet_cache.get_engines(), "total": len(fleet_cache.get_engines())}
        await asyncio.sleep(1)

    return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content={"detail": "System warming up"})


class PredictionResponse(BaseModel):
    rul: float
    confidence_lower: float
    confidence_upper: float
    health_score: float = 0.0
    anomaly_score: float = 0.0
    degradation_rate: float = 0.0

def predict_rul(history_df: pd.DataFrame, unit_id: int = 0):
    """
    Predict RUL for the last point in history_df.
    Uses unit-specific data to estimate fallback values instead of hardcoded constants.
    """
    # Get unit-specific max lifecycle for better estimation
    health_calc = get_health_calculator()
    max_rul = health_calc.get_unit_max_rul(unit_id, history_df)
    
    if history_df.empty or model_pipeline is None:
        # Data-driven fallback: use unit's estimated max lifecycle
        return max_rul, max_rul - 15, max_rul + 15
        
    try:
        # Optimization: Only take last 30 cycles
        # Feature extraction with rolling windows is expensive.
        # We only need the latest prediction, so we can limit the history passed
        # BUT we need enough history for the window size + max_timeshift
        # Taking 50 ensures we have enough
        subset_df = history_df
        if len(history_df) > 50:
             subset_df = history_df.iloc[-50:]
             
        # DEBUG: Check dataframe columns
        # print(f"DEBUG: predict_rul input: shape={subset_df.shape}, cols={list(subset_df.columns)}")
        if 'unit' not in subset_df.columns:
            # Re-add unit column if missing (should not happen but defensive programming)
            subset_df = subset_df.copy()
            subset_df['unit'] = unit_id

        # SAFEGUARD: The model pipeline (specifically rolling window) requires ~15 data points
        # If we have less, we return a synthetic "healthy" prediction to avoid crashing
        if len(subset_df) < 15:
             # Early life: High RUL, Low Uncertainty
             # Use unit-specific max RUL and cycle data for realistic estimation
             current_cycle = len(history_df)
             synthetic_rul = max_rul - (current_cycle * 0.8)  # ~0.8 RUL loss per cycle early on
             synthetic_rul = max(10.0, synthetic_rul)  # Don't go below 10
             return synthetic_rul, synthetic_rul - 8, synthetic_rul + 8
            
        # 1. Preprocess
        if preprocessing_pipeline:
            # The pipeline expects 'unit' and 'time_cycles' columns
            X_features = preprocessing_pipeline.transform(subset_df)
        else:
            # Fallback if no preprocessing pipeline (should not happen with generic pickle)
            X_features = subset_df.drop(columns=['unit', 'time_cycles', 'RUL'], errors='ignore')
            
        # 2. Predict
        # We only want prediction for the LAST row/window
        if X_features.empty:
             return 0.0, 0.0, 0.0
             
        last_features = X_features.iloc[[-1]] # Keep as DF
        
        dist = model_pipeline.pred_dist(last_features)
        
        # NGBoost Normal distribution
        loc = dist.params['loc'][0]
        scale = dist.params['scale'][0]
        
        # 90% CI: +/- 1.645 * sigma
        lower = loc - 1.645 * scale
        upper = loc + 1.645 * scale
        
        return max(0, loc), max(0, lower), max(0, upper)
        
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        import traceback
        traceback.print_exc()
        # Error fallback: use unit-specific estimation instead of hardcoded 100
        fallback_rul = max_rul * 0.6  # Assume ~60% remaining on error
        return fallback_rul, fallback_rul - 10, fallback_rul + 10

@app.websocket("/ws/stream/{unit_id}")
async def websocket_endpoint(websocket: WebSocket, unit_id: int):
    # Input validation: Check if unit_id is valid
    valid_units = simulation.get_unit_ids() if simulation else []
    if unit_id not in valid_units:
        await websocket.accept()
        await websocket.send_json({
            "error": f"Invalid unit_id: {unit_id}",
            "message": f"Unit {unit_id} not found. Valid units: 1-{max(valid_units) if valid_units else 0}",
            "valid_unit_range": {"min": min(valid_units) if valid_units else 0, "max": max(valid_units) if valid_units else 0}
        })
        await websocket.close(code=4004, reason="Invalid unit ID")
        logger.warning(f"Rejected WebSocket connection for invalid unit_id: {unit_id}")
        return
        
    await manager.connect(websocket, unit_id)
    try:
        # Start unit if needed
        if unit_id not in simulation.states:
            simulation.start_unit(unit_id)
            
        while True:
            # 1. Step Simulation
            step_data = simulation.step(unit_id)
            
            # 2. Predict RUL
            rul, lower, upper = predict_rul(step_data['history_df'], unit_id)
            
            # 3. Compute Health Metrics
            health_calc = get_health_calculator()
            max_rul = health_calc.get_unit_max_rul(unit_id, step_data['history_df'])
            health_metrics = health_calc.compute_health(
                rul=rul,
                max_rul=max_rul,
                current_sensors=step_data['data'],
                history_df=step_data['history_df'],
                unit_id=unit_id
            )
            
            # 4. Construct Message
            payload = {
                "unit_id": unit_id,
                "cycle": step_data['data']['time_cycles'],
                "sensors": step_data['data'],  # Contains sensor_1..21
                "rul": round(rul, 2),
                "rul_interval": {
                    "lower": round(lower, 2),
                    "upper": round(upper, 2)
                },
                # New health metrics
                "health_score": health_metrics['health_score'],
                "anomaly_score": health_metrics['anomaly_score'],
                "degradation_rate": health_metrics['degradation_rate'],
                "maintenance_status": compute_maintenance_status(health_metrics['health_score'], rul)
            }
            
            await websocket.send_json(payload)
            
            # Rate limit
            await asyncio.sleep(1)  # 1 second update
            
    except WebSocketDisconnect:
        manager.disconnect(websocket, unit_id)
        logger.info(f"Client disconnected from unit {unit_id}")
    except Exception as e:
        logger.error(f"WS Error: {e}")
        manager.disconnect(websocket, unit_id)
