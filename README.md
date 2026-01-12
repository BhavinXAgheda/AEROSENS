# 🚀 AeroSens: Predictive Maintenance System

<div align="center">

**Real-time Aircraft Engine Health Monitoring with Probabilistic AI**

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![React](https://img.shields.io/badge/React-19.2-61dafb.svg)](https://reactjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-1.1.0-009688.svg)](https://fastapi.tiangolo.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[Features](#-features) • [Quick Start](#-quick-start) • [Tech Stack](#-tech-stack) • [Documentation](#-documentation)

</div>

---

## 📖 Overview

**AeroSens** is an industrial-grade predictive maintenance platform that monitors aircraft turbofan engines in real-time using **probabilistic machine learning**. Unlike traditional maintenance systems, AeroSens doesn't just predict *when* an engine will fail—it quantifies the **uncertainty** of that prediction, enabling risk-aware decision-making.

### The Problem
- **Preventive Maintenance**: Wastes 20-40% of component life by replacing parts too early
- **Corrective Maintenance**: Catastrophic failures lead to $150K+/hour downtime costs

### The Solution
**Condition-Based Maintenance (CBM)** powered by:
- 🎯 **NGBoost** probabilistic predictions with 90% confidence intervals
- 📊 Real-time anomaly detection across 21 sensor streams
- 🔮 Remaining Useful Life (RUL) estimation with uncertainty quantification
- 🌐 Modern web dashboard with live 3D engine visualization

---

## ✨ Features

### 🧠 **Intelligent Predictions**
- **Probabilistic RUL Forecasting**: NGBoost model outputs mean + uncertainty (μ, σ)
- **Multi-Factor Health Scoring**: Composite metric weighing RUL (60%), anomaly detection (25%), and degradation rate (15%)
- **Time-Series Feature Engineering**: TSFresh extraction with PCA dimensionality reduction

### 📡 **Real-Time Monitoring**
- **WebSocket Streaming**: 1Hz telemetry updates with <50ms latency
- **Fleet Overview Dashboard**: Cached metrics for 100+ engines
- **Live 3D Visualization**: Interactive turbine model with Three.js

### 🎨 **Premium UI/UX**
- **Glassmorphism Design**: Modern dark mode with vibrant accents
- **Responsive Charts**: Recharts with confidence interval shading
- **Framer Motion Animations**: Smooth micro-interactions

### 🔧 **Production-Ready**
- **Performance Optimized**: Background cache warming, async I/O
- **Rate Limiting**: 60 req/min per IP via SlowAPI
- **Observability**: Prometheus metrics at `/metrics` endpoint

---

## 🚀 Quick Start

### Prerequisites
- **Python** 3.10+ ([Download](https://www.python.org/downloads/))
- **Node.js** 18+ LTS ([Download](https://nodejs.org/))
- **Git** ([Download](https://git-scm.com/))

### 1️⃣ Clone & Setup Data

```bash
# Clone repository
git clone <repository-url>
cd air-craft2

# Download NASA CMAPSS dataset
wget -O CMAPSSData.zip https://ti.arc.nasa.gov/c/6/
unzip -d CMAPSSData/ CMAPSSData.zip
```

### 2️⃣ Backend Setup

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Start FastAPI server
cd backend
uvicorn main:app --reload --port 8000
```

✅ Backend running at `http://localhost:8000`

### 3️⃣ Frontend Setup

**Open a new terminal:**

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

✅ Dashboard available at `http://localhost:5173`

### 4️⃣ Verify Installation

1. Check backend health: `http://localhost:8000/`
2. Open dashboard: `http://localhost:5173`
3. Look for **green pulsing indicator** (WebSocket connected)
4. Select an engine from the fleet view to see real-time predictions

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **FastAPI** | High-performance async API framework |
| **NGBoost** | Probabilistic gradient boosting for RUL prediction |
| **Pandas/NumPy** | Time-series data processing |
| **TSFresh** | Automated feature extraction |
| **Uvicorn** | ASGI server with WebSocket support |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 19** | Modern UI with concurrent rendering |
| **Vite** | Lightning-fast build tool |
| **Tailwind CSS** | Utility-first styling |
| **Recharts** | Real-time data visualization |
| **Three.js + R3F** | 3D engine model rendering |
| **Framer Motion** | Smooth animations |

### Data
- **NASA CMAPSS FD001**: 100 turbofan engines run-to-failure
- **21 Sensors**: Temperature, pressure, speed measurements
- **3 Operating Conditions**: Sea-level HPC degradation simulation

📚 **[View Complete Tech Stack →](TECH_STACK.md)**

---

## 📊 Machine Learning Pipeline

```
Raw Sensor Data (21 channels)
    ↓
Rolling Window (50 cycles)
    ↓
Feature Engineering (TSFresh + PCA)
    ↓
NGBoost Model
    ↓
Probabilistic Output (μ ± σ)
    ↓
90% Confidence Interval
```

### Model Performance
- **Evaluation Metrics**: PHM08 Score, RMSE, Prognostic Horizon
- **Training Data**: NASA CMAPSS FD001 (100 engines)
- **Features**: 14 critical sensors after dimensionality reduction

🔬 **[Explore Notebooks →](notebooks/)**

---

## 📁 Project Structure

```
air-craft2/
├── backend/              # FastAPI server
│   ├── main.py          # API endpoints + WebSocket
│   ├── simulator.py     # Engine degradation simulator
│   ├── health_calculator.py  # Health scoring logic
│   └── requirements.txt
├── frontend/            # React dashboard
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Dashboard views
│   │   └── services/    # API/WebSocket clients
│   └── package.json
├── notebooks/           # Jupyter analysis
│   ├── 1-EDA.ipynb
│   ├── 2-target-metrics-baseline.ipynb
│   ├── 3-features_engineering.ipynb
│   ├── 4-predict_rul_with_ML.ipynb
│   └── 5-improve_eol_accuracy_ngboost.ipynb
├── src/                 # Shared Python modules
│   ├── data.py
│   ├── features.py
│   └── evaluation.py
├── CMAPSSData/          # NASA dataset
└── model_pipeline.joblib  # Trained NGBoost model
```

---

## 📖 Documentation

| Document | Description |
|----------|-------------|
| **[TECH_STACK.md](TECH_STACK.md)** | Comprehensive technology stack breakdown |
| **[PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)** | Architecture, ML pipeline, deployment guide |
| **[notebooks/](notebooks/)** | Jupyter notebooks with EDA and model training |

---

## 🎯 Use Cases

### Exhibition Mode
Perfect for demos and presentations:
1. Press **F11** for fullscreen
2. Select an engine to start real-time streaming
3. Highlight the **confidence interval** (blue shaded area)
4. Explain **degradation tracking** (sensor drift visualization)

### Development Mode
For researchers and engineers:
- Modify feature engineering in `src/features.py`
- Experiment with models in Jupyter notebooks
- Extend API endpoints in `backend/main.py`
- Customize dashboard in `frontend/src/`

---

## 🔍 Key Features to Highlight

### 1. **Probabilistic Predictions**
Unlike deterministic models, AeroSens outputs a **distribution** of possible RUL values:
```
Predicted RUL: 124 cycles
90% Confidence: [110, 139] cycles
```
This allows maintenance teams to assess risk tolerance.

### 2. **Anomaly Detection**
Real-time Z-score analysis across 14 critical sensors identifies abnormal behavior before failure.

### 3. **Degradation Tracking**
Visual trends show how temperature, pressure, and speed drift over time.

### 4. **Fleet Management**
Monitor 100+ engines simultaneously with cached metrics (<50ms response time).

---

## 🧪 Development Workflow

### Run Jupyter Notebooks
```bash
source venv/bin/activate
jupyter notebook
```

### Run Tests
```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

### Code Quality
```bash
# Python formatting
black backend/

# Python linting
flake8 backend/

# JavaScript linting
cd frontend && npm run lint
```

---

## 📚 References

1. **Saxena et al. (2008)** - "Damage Propagation Modeling for Aircraft Engine Run-to-Failure Simulation", PHM08
2. **Saxena et al. (2010)** - "Metrics for Offline Evaluation of Prognostic Performance"
3. **Christ et al. (2016)** - "Distributed and parallel time series feature extraction" (TSFresh)
4. **Dempster et al. (2019)** - "ROCKET: Exceptionally fast and accurate time series classification"

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **NASA Prognostics Center of Excellence** for the CMAPSS dataset
- **NGBoost Team** for the probabilistic ML framework
- **FastAPI** and **React** communities for excellent documentation

---

<div align="center">

**Built with ❤️ for safer skies**

[⬆ Back to Top](#-aerosens-predictive-maintenance-system)

</div>
