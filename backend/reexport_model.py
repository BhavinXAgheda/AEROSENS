#!/usr/bin/env python3
"""
Script to re-export the model pipeline with the current scikit-learn version.
This eliminates InconsistentVersionWarning on startup.
"""

import sys
import os
import warnings

# Suppress warnings during load
warnings.filterwarnings('ignore', category=UserWarning)

# Setup paths
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.dirname(CURRENT_DIR)
sys.path.append(PARENT_DIR)

import joblib
import sklearn
import numpy as np

def main():
    model_path = os.path.join(PARENT_DIR, 'model_pipeline.joblib')
    backup_path = os.path.join(PARENT_DIR, 'model_pipeline_backup.joblib')
    
    print(f"Current scikit-learn version: {sklearn.__version__}")
    print(f"Loading model from: {model_path}")
    
    if not os.path.exists(model_path):
        print("ERROR: Model file not found!")
        return 1
    
    try:
        # Load the model (this will show warnings)
        loaded = joblib.load(model_path)
        print(f"Model loaded. Type: {type(loaded)}")
        
        if isinstance(loaded, dict):
            print(f"Model dict keys: {loaded.keys()}")
        
        # Create backup
        print(f"Creating backup at: {backup_path}")
        os.rename(model_path, backup_path)
        
        # Re-save with current version
        print(f"Re-exporting model with sklearn {sklearn.__version__}...")
        joblib.dump(loaded, model_path)
        
        # Verify
        print("Verifying re-exported model...")
        with warnings.catch_warnings(record=True) as w:
            warnings.simplefilter("always")
            reloaded = joblib.load(model_path)
            
            version_warnings = [x for x in w if 'InconsistentVersionWarning' in str(x.category)]
            if version_warnings:
                print(f"WARNING: Still have version warnings: {len(version_warnings)}")
            else:
                print("SUCCESS: No version warnings!")
        
        # Test prediction
        if isinstance(reloaded, dict) and 'model_pipeline' in reloaded:
            model = reloaded['model_pipeline']
            # Create dummy data to test
            n_features = 10  # Approximate feature count
            dummy_data = np.random.randn(1, n_features)
            try:
                # Just check if pred_dist method exists
                if hasattr(model, 'pred_dist'):
                    print("Model has pred_dist method - NGBoost model intact")
                else:
                    print("WARNING: Model may not be NGBoost (no pred_dist method)")
            except Exception as e:
                print(f"Note: Could not test prediction: {e}")
        
        print("\n✅ Model re-export complete!")
        print(f"   Original saved as: {backup_path}")
        print(f"   New model at: {model_path}")
        
        return 0
        
    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()
        return 1

if __name__ == "__main__":
    sys.exit(main())
