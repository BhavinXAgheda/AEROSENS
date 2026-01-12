import pandas as pd
import numpy as np
import threading
import time
import random
from typing import Dict, Optional, Tuple

# We will import src.data after path fix in main, but for type hinting we assume it exists
# from src.data import read_dataset, SENSOR_COLUMNS, OP_SETTING_COLUMNS

class EngineSimulator:
    def __init__(self, data_path: str = "CMAPSSData", dataset_name: str = "FD001"):
        self.data_path = data_path
        self.dataset_name = dataset_name
        self.train_data = None
        self.units_data: Dict[int, pd.DataFrame] = {}
        
        # Simulation state
        # unit_id -> { 'current_cycle': int, 'max_cycles': int, 'history': pd.DataFrame, 'active': bool }
        self.states: Dict[int, Dict] = {}
        
        self._load_data()

    def _load_data(self):
        try:
            # We assume src.data is available in path
            from src.data import read_dataset, SENSOR_COLUMNS
            print(f"Loading dataset {self.dataset_name}...")
            # Note: read_dataset relies on global DATA_DIR which might be wrong
            # We will patch it or ensure CWD is correct before calling this
            train, _, _ = read_dataset(self.dataset_name)
            self.train_data = train
            self.sensor_columns = SENSOR_COLUMNS
            
            # Group by unit for easy access
            count = 0
            for unit_id, group in self.train_data.groupby('unit'):
                if count >= 25:
                    break
                self.units_data[unit_id] = group.sort_values('time_cycles')
                count += 1
                
            print(f"Loaded {len(self.units_data)} units.")
            
        except Exception as e:
            print(f"Error loading data: {e}")
            # Fallback for demo if data missing
            self.train_data = pd.DataFrame()

    def get_unit_ids(self):
        return list(self.units_data.keys())

    def start_unit(self, unit_id: int):
        if unit_id not in self.units_data:
            raise ValueError(f"Unit {unit_id} not found")
            
        unit_df = self.units_data[unit_id]
        max_cycles = unit_df['time_cycles'].max()
        
        # Scenario Logic
        start_ratio = 0.0
        
        # User requested scenarios:
        # 1-10: Normal data (low degradation start) -> 0%
        # 11-20: Medium risk data -> 60% life passed
        # 21-25: Critical risk data -> 90% life passed
        
        if 1 <= unit_id <= 10:
            start_ratio = 0.05 # Start at 5% life (basically new)
        elif 11 <= unit_id <= 20:
            start_ratio = 0.60 # Medium degradation
        elif 21 <= unit_id <= 25:
            start_ratio = 0.90 # Critical degradation
            
        start_idx = int((len(unit_df) - 1) * start_ratio)
        
        self.states[unit_id] = {
            'current_idx': start_idx,
            'max_idx': len(unit_df) - 1,
            'data': unit_df,
            'history': pd.DataFrame(), # Cumulative history for model
            'active': True
        }
        print(f"Started simulation for Unit {unit_id} at cycle {unit_df.iloc[start_idx]['time_cycles']} (Max: {max_cycles})")

    def step(self, unit_id: int) -> Optional[Dict]:
        """
        Advances simulation by one cycle.
        Returns dictionary with sensor data and full history for model prediction.
        """
        if unit_id not in self.states:
            self.start_unit(unit_id)
            
        state = self.states[unit_id]
        
        if state['current_idx'] > state['max_idx']:
            # Restart
            print(f"Unit {unit_id} completed. Restarting...")
            self.start_unit(unit_id)
            state = self.states[unit_id]
        
        # Get current row
        row = state['data'].iloc[state['current_idx']]
        
        # Update history
        # We need to append this row to history
        # Efficiently appending to DF is slow, but for 1 row/sec it's fine
        current_df = state['data'].iloc[:state['current_idx']+1]
        
        state['current_idx'] += 1
        
        # Convert row to dict for frontend
        data_dict = row.to_dict()
        
        return {
            'data': data_dict,
            'history_df': current_df
        }

    def get_full_history(self, unit_id: int) -> pd.DataFrame:
        if unit_id in self.states:
            idx = self.states[unit_id]['current_idx']
            return self.states[unit_id]['data'].iloc[:idx]
        return pd.DataFrame()
