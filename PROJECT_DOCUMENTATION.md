# AeroSens: Predictive Maintenance System Documentation

## 1. Executive Summary

### 1.1 Overview
**AeroSens** is an advanced, industrial-grade predictive maintenance platform designed to monitor the health of aircraft turbofan engines in real-time. By leveraging **NGBoost (Natural Gradient Boosting)**, the system goes beyond simple failure prediction to provide **probabilistic Remaining Useful Life (RUL)** estimates. This means it predicts *when* an engine will fail and quantifies the *certainty* of that prediction, allowing maintenance teams to make risk-aware decisions.

### 1.2 The Business Problem
Aircraft engines are high-value assets where downtime costs can exceed $150,000 per hour. Traditional maintenance strategies fall into two inefficient categories:
1.  **Preventive Maintenance (Time-Based)**: Replacing parts every $X$ hours regardless of condition. This wastes 20-40% of the component's useful life.
2.  **Corrective Maintenance (Failure-Based)**: Fixing parts after they break. In aviation, this is catastrophic and unacceptable.

### 1.3 The AeroSens Solution
AeroSens implements **Condition-Based Maintenance (CBM)** using a digital twin approach. It continuously streams telemetry data from the engine, feeding it into an AI model that:
*   **Detects Anomalies**: Identifies deviations from normal operating behavior using statistical baseline comparison (Z-Scores).
*   **Predicts Failure**: Estimates the exact number of cycles remaining until failure.
*   **Quantifies Risk**: Provides a 90% confidence interval (e.g., "Failure between 130-150 cycles").

---

## 2. Technical Architecture Specification

The system employs a decoupled microservices architecture to ensure scalability and high availability.

### 2.1 Backend Core (Python/FastAPI)
The backend is the computational powerhouse of the system, designed to handle high-frequency time-series data.

*   **API Framework**: **FastAPI** (Python 3.10+) known for its high performance (comparable to NodeJS/Go) and native async support.
*   **Data Processing**: **Pandas** and **NumPy** for vectorised operations on sensor arrays.
*   **ML Serving**: **Scikit-Learn** pipelines wrapping **NGBoost** estimators.
*   **Concurrency**: Uses Python's `asyncio` for non-blocking I/O.
    *   *Optimization*: A `FleetMetricsCache` runs in the background, pre-computing health scores for all 100 engines. This reduces the `/api/fleet/overview` response time from **~30 seconds to <50 milliseconds**.
*   **WebSocket Management**: A dedicated `ConnectionManager` handles active streaming connections, allowing multiple clients (e.g., Dashboard, Mobile App, HQ) to subscribe to the same engine feed simultaneously.

### 2.2 Frontend Interface (React)
The frontend is a modern Single Page Application (SPA) providing a "Glassmorphism" inspired command center.

*   **Framework**: **React 19** with **Vite** build tool.
*   **State Management**: Complex React Hooks (`useEffect`, `useRef`) manage WebSocket lifecycles and historical data buffers.
*   **Visualization**:
    *   **Recharts**: High-performance line charts for RUL trends and confidence intervals.
    *   **Interactive Tables**: Sortable/filterable fleet view with status indicators.
    *   **Three.js (Planned)**: For 3D Digital Twin visualization.

### 2.3 Data Persistence & Source
*   **Dataset**: **NASA CMAPSS FD001** (Turbofan Engine Degradation Simulation).
    *   *Scale*: 100 Engines run-to-failure.
    *   *Conditions*: Sea Level.
    *   *Fault Mode*: High-Pressure Compressor (HPC) degradation.

---

## 3. Data & Logic Flow

### 3.1 Advanced Health Calculation Logic
The system computes a composite **Health Score (0-100)** using a weighted multi-factor analysis (defined in `health_calculator.py`):

$$ \text{Health} = (w_1 \cdot \text{RUL}_{\%} ) - (w_2 \cdot \text{Anomaly}) - (w_3 \cdot \text{Degradation}) $$

| Component | Weight | Description |
|-----------|--------|-------------|
| **RUL Percentage** | **60%** | The raw remaining life (e.g., 50 cycles left on a 200 cycle max life = 25%). |
| **Anomaly Score** | **25%** | RMS of Z-Scores across 14 critical sensors. Penalizes engines behaving erratically. |
| **Degradation Rate** | **15%** | The slope of RUL decay. Engines dying *faster* than 1 cycle/cycle are penalized. |

**Critical Sensors Monitored**:
Sensors 2, 3, 4, 7, 8, 9, 11, 12, 13, 14, 15, 17, 20, 21 (Pressure, Temperature, Speed).

### 3.2 System Flow Diagrams

#### Detailed Communication Architecture (ASCII)
*This diagram illustrates the request/response lifecycle suitable for PDF documentation.*

```text
                                       +-------------------------------------+
                                       |       NASA CMAPSS DATASET           |
                                       |   (Static Files: train/test/RUL)    |
                                       +------------------+------------------+
                                                          |
                                                          v
+------------------------+             +------------------+------------------+
|   BROWSER CLIENT       |             |   ENGINE SIMULATOR (simulator.py)   |
| (React Application)    |             |                                     |
+------------------------+             | 1. Loads Data into Memory           |
|                        |             | 2. Maintains State per Unit (1-100) |
| [ 1. Open Connection ] |             | 3. Step() -> Emits next sensor row  |
|           |            |             +------------------+------------------+
|           | WS Connect |                                |
|           v            |                                | (Raw Sensor Data)
|                        |                                v
| [ 2. Receive Stream ] <------------+ +------------------+------------------+
|     (JSON Packet)      |           | |     ML INFERENCE PIPELINE           |
|     - RUL: 124.5       |           | |                                     |
|     - Lower: 110.0     |           | | A. Rolling Window (Last 50 cycles)  |
|     - Upper: 139.0     |           | | B. Feature Eng (Mean, Std, PCA)     |
|     - Health: 85%      |           | | C. NGBoost Pred (Loc, Scale)        |
|                        |           | +------------------+------------------+
+------------------------+           |                    |
                                     |                    | (RUL Dist + History)
                                     |                    v
                                     | +------------------+------------------+
                                     | |   HEALTH CALCULATOR (Logic Layer)   |
                                     | |                                     |
                                     +-| A. Compute RUL % (vs Max Life)      |
                                       | B. Calculate Sensor Z-Scores        |
                                       | C. Derive Degradation Slope         |
                                       +-------------------------------------+
```

#### Detailed Component Interaction (Mermaid)

```mermaid
sequenceDiagram
    participant User as React Frontend
    participant API as FastAPI Backend
    participant Sim as Engine Simulator
    participant ML as NGBoost Model
    participant Calc as Health Calculator

    Note over API: Startup: Load Model & Warm Cache
    
    User->>API: GET /api/fleet/overview
    API->>API: Check FleetMetricsCache
    API-->>User: { total: 100, avg_health: 78%... }

    User->>API: WS /ws/stream/engine_42
    activate API
    
    loop Every 1 Second
        API->>Sim: step(unit_id=42)
        Sim-->>API: { sensors: {...}, history_df: [...] }
        
        API->>ML: predict(history_df)
        ML-->>API: { mean: 145.2, std: 12.1 }
        
        API->>Calc: compute_health(rul, sensors, history)
        Calc-->>API: { score: 82.5, status: "ok" }
        
        API-->>User: JSON Payload { rul, confidence, sensors, health }
    end
    
    deactivate API
```

---

## 4. Machine Learning Pipeline Details

The pipeline handles the "Sampled-Data Control System" complexities of real-world IoT data.

### 4.1 Feature Engineering (`src/features.py`)
Before the model sees the data, raw sensor readings undergo rigorous transformation:

1.  **Windowing**: The model uses a **Rolling Window** size of **50 cycles**. A single instant of data is insufficient to determine engine health; the *trend* is what matters.
2.  **TSFresh Extraction**: We extract time-series characteristics:
    *   **Linear Trends**: Slope and intercept (detecting rapid heating/pressure loss).
    *   **Aggregates**: Rolling mean and variance.
3.  **Dimensionality Reduction**:
    *   **Low Variance Filter**: Removes constants.
    *   **PCA (Principal Component Analysis)**: Projects the 24-dimensional sensor space into a lower-dimensional manifold to capture the "main directions" of degradation.

### 4.2 The Probabilistic Model (NGBoost)
*   **Model Type**: Natural Gradient Boosting.
*   **Base Learner**: Decision Trees (max_depth=3).
*   **Objective**: Maximum Likelihood Estimation (MLE) of a Normal Distribution.
*   **Output Parameters**:
    *   $\mu$ (Loc): The expected RUL.
    *   $\sigma$ (Scale): The uncertainty (aleatoric uncertainty).
*   **Inference Logic**:
    ```python
    # 90% Confidence Interval Calculation
    dist = model.pred_dist(features)
    predicted_rul = dist.params['loc']
    uncertainty = dist.params['scale']
    
    lower_bound = predicted_rul - (1.645 * uncertainty)
    upper_bound = predicted_rul + (1.645 * uncertainty)
    ```

### ML Pipeline Structure Diagram (ASCII)

```text
[ Input: Continuous Sensor Stream ]
            ||
            \/
+===========================+
|   PRE-PROCESSING STAGE    |
+===========================+
| 1. Buffer Accumulation    |  <-- Collects last 50 data points
| 2. Handling Missing Data  |  <-- Forward Fill / Back Fill
+-----------++--------------+
            ||
            \/
+===========================+
|   FEATURE EXTRACTION      |
+===========================+
| 1. Rolling Statistics     |  <-- Calculates Mean, Std, Min, Max
| 2. Sensor Selection       |  <-- Filters only 14 critical sensors
| 3. PCA Transformation     |  <-- Reduces noise, keeps signal
+-----------++--------------+
            ||
            \/
+===========================+       +-------------------------+
|      NGBOOST MODEL        |  ==>  |  Predicted Mean (Mu)    |
+===========================+       +-------------------------+
                                    |  Predicted Std (Sigma)  |
                                    +-----------++------------+
                                                ||
                                                \/
                                    +-------------------------+
                                    |   CONFIDENCE INTERVAL   |
                                    |    [ Mu - 1.645*Sig,    |
                                    |      Mu + 1.645*Sig ]   |
                                    +-------------------------+
```

### Flowchart for ML Training vs. Inference (Mermaid)

```mermaid
graph TD
    classDef training fill:#e1f5fe,stroke:#01579b,stroke-width:2px;
    classDef inference fill:#f3e5f5,stroke:#4a148c,stroke-width:2px;

    subgraph TrainingPhase["Training Phase (Offline)"]
        Raw[Training Data FD001]:::training --> Prep[Label Generation (RUL)]:::training
        Prep --> Feat[Feature Extraction]:::training
        Feat --> Fit[Fit NGBoost Model]:::training
        Fit --> Save[Save .joblib Artifact]:::training
    end

    subgraph InferencePhase["Inference Phase (Real-Time)"]
        Stream[Live Stream]:::inference --> Window[Window Buffer (50)]:::inference
        Window --> FeatLive[Feature Extraction]:::inference
        Load[Load .joblib]:::inference -.-> FeatLive
        Load -.-> Predict[Predict RUL Dist]:::inference
        FeatLive --> Predict
    end
```

---

## 5. Deployment Guide

### 5.1 Prerequisites
*   **Operating System**: macOS, Linux, or Windows (WSL2).
*   **Python**: Version 3.10 or higher.
*   **Node.js**: Version 18 (LTS) or higher.

### 5.2 Storage Setup
The core model and data must be present in the project root:
```text
air-craft2/
├── model_pipeline.joblib   # The trained AI brain (approx 5MB)
└── CMAPSSData/             # Folder containing:
    ├── train_FD001.txt, test_FD001.txt, RUL_FD001.txt
```

### 5.3 Quick Start Commands

**Terminal 1: Start Backend Server**
```bash
# Navigate to backend directory
cd backend

# Install dependencies
pip install -r requirements.txt

# Start API Server with hot-reload
# --reload implies changes to code will auto-restart server
uvicorn main:app --reload --port 8000
```
*Wait for the log message: `Application startup complete.`*

**Terminal 2: Start Frontend Application**
```bash
# Navigate to frontend directory
cd frontend

# Install Node modules (first time only)
npm install

# Start Vite Development Server
npm run dev
```
*The application will launch at `http://localhost:5173`. Open this link in Chrome or Edge.*

### 5.4 Troubleshooting
*   **"Model not found"**: Ensure `model_pipeline.joblib` is in the root directory, not inside `backend/`.
*   **Frontend shows "Connecting..." indefinitely**: Check if the backend is running on port 8000. Inspect the browser console (F12) for WebSocket connection errors.
*   **Performance Issues**: If the simulation stutters, ensure no other heavy processes are running. The NGBoost inference is CPU-intensive.
