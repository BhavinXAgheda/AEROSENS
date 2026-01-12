from datetime import datetime
import pandas as pd
import numpy as np
from tsfresh import extract_features, select_features
from tsfresh.utilities.dataframe_functions import roll_time_series
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.feature_selection import VarianceThreshold
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from .data import calculate_RUL, SENSOR_COLUMNS

class LowVarianceFeaturesRemover(BaseEstimator, TransformerMixin):
    def __init__(self, threshold=0):
        self.threshold = threshold
        self.selector = VarianceThreshold(threshold=threshold)

    def fit(self, X):
        self.selector.fit(X)
        return self

    def transform(self, X):
        X_t = self.selector.transform(X)
        droped_features = X.columns[~self.selector.get_support()]
        print(f'Droped low variance features: {droped_features.to_list()}')
        return pd.DataFrame(X_t, columns=self.selector.get_feature_names_out(), index=X.index)

class ScalePerEngine(BaseEstimator, TransformerMixin):
    '''
    Scale individual engines time series with respect to its start.
    Substract firts `n_first_cycles` AVG values from time series.
    '''
    def __init__(self, n_first_cycles=20, sensors_columns=SENSOR_COLUMNS):
        self.n_first_cycles = n_first_cycles
        self.sensors_columns = sensors_columns

    def fit(self, X):
        return self

    def transform(self, X):
        self.sensors_columns = [x for x in X.columns if x in self.sensors_columns]

        init_sensors_avg = X[X['time_cycles'] <= self.n_first_cycles] \
            .groupby(by=['unit'])[self.sensors_columns] \
            .mean() \
            .reset_index()

        X_t = X[X['time_cycles'] > self.n_first_cycles].merge(
            init_sensors_avg,
            on=['unit'], how='left', suffixes=('', '_init_v')
        )

        for SENSOR in self.sensors_columns:
            X_t[SENSOR] = X_t[SENSOR] - X_t['{}_init_v'.format(SENSOR)]

        drop_columns = X_t.columns.str.endswith('init_v')
        return X_t[X_t.columns[~drop_columns]]

class RollTimeSeries(BaseEstimator, TransformerMixin):
    def __init__(self, min_timeshift, max_timeshift, rolling_direction):
        self.min_timeshift = min_timeshift
        self.max_timeshift = max_timeshift
        self.rolling_direction = rolling_direction
        
    def fit(self, X):
        return self
    
    def transform(self, X):
        _start = datetime.now()
        print('Start Rolling TS')
        X_t = roll_time_series(
                    X, column_id='unit', column_sort='time_cycles', 
                    rolling_direction=self.rolling_direction,
                    min_timeshift=self.min_timeshift,
                    max_timeshift=self.max_timeshift)
        print(f'Done Rolling TS in {datetime.now() - _start}')
        return X_t

tsfresh_calc = {
    'mean_change': None,
    'mean': None,
    'standard_deviation': None,
    'root_mean_square': None,
    'last_location_of_maximum': None,
    'first_location_of_maximum': None,
    'last_location_of_minimum': None,
    'first_location_of_minimum': None,
    'maximum': None,
    'minimum': None,
    'time_reversal_asymmetry_statistic': [{'lag': 1}, {'lag': 2}, {'lag': 3}],
    'c3': [{'lag': 1}, {'lag': 2}, {'lag': 3}],
    'cid_ce': [{'normalize': True}, {'normalize': False}],
    'autocorrelation': [{'lag': 0},
        {'lag': 1},
        {'lag': 2},
        {'lag': 3},],
    'partial_autocorrelation': [{'lag': 0},
        {'lag': 1},
        {'lag': 2},
        {'lag': 3},],
    'linear_trend': [
        {'attr': 'intercept'},
        {'attr': 'slope'},
        {'attr': 'stderr'}],
    'augmented_dickey_fuller': [{'attr': 'teststat'},
        {'attr': 'pvalue'},
        {'attr': 'usedlag'}],
    'linear_trend_timewise': [
        {'attr': 'intercept'},
        {'attr': 'slope'}],
    'lempel_ziv_complexity': [{'bins': 2},
        {'bins': 3},
        {'bins': 5},
        {'bins': 10},
        {'bins': 100}],
    'permutation_entropy': [{'tau': 1, 'dimension': 3},
        {'tau': 1, 'dimension': 4},
        {'tau': 1, 'dimension': 5},
        {'tau': 1, 'dimension': 6},
        {'tau': 1, 'dimension': 7}],
    'fft_coefficient': [
        {'coeff': 0, 'attr': 'abs'},
        {'coeff': 1, 'attr': 'abs'},
        {'coeff': 2, 'attr': 'abs'},
        {'coeff': 3, 'attr': 'abs'},
        {'coeff': 4, 'attr': 'abs'},
        {'coeff': 5, 'attr': 'abs'},
        {'coeff': 6, 'attr': 'abs'},
        {'coeff': 7, 'attr': 'abs'},
        {'coeff': 8, 'attr': 'abs'},
        {'coeff': 9, 'attr': 'abs'},
        {'coeff': 10, 'attr': 'abs'},],
    'fft_aggregated': [{'aggtype': 'centroid'},
        {'aggtype': 'variance'},
        {'aggtype': 'skew'},
        {'aggtype': 'kurtosis'}],
}

class TSFreshFeaturesExtractor(BaseEstimator, TransformerMixin):
    def __init__(self, calc=tsfresh_calc):
        self.calc = calc
        
    def _clean_features(self, X):
        old_shape = X.shape
        X_t = X.T.drop_duplicates().T
        print(f'Droped {old_shape[1] - X_t.shape[1]} duplicate features')

        old_shape = X_t.shape
        X_t = X_t.dropna(axis=1)
        print(f'Droped {old_shape[1] - X_t.shape[1]} features with NA values')
        return X_t
    
    def fit(self, X):
        return self
    
    def transform(self, X):
        _start = datetime.now()
        print('Start Extracting Features')
        
        # FIX: Handle NaNs which cause tsfresh to crash
        # We use ffill() to propagate last valid observation forward
        # and bfill() to handle any initial NaNs
        # Finally use fillna(0) to catch any remaining NaNs (e.g. all-NaN columns)
        X_clean = X.copy()
        X_clean = X_clean.ffill().bfill().fillna(0)
        
        # Determine columns to pass
        cols_to_use = ['id', 'time_cycles'] + [c for c in X_clean.columns if c.startswith('sensor')]
        
        X_t = extract_features(
            X_clean[cols_to_use], 
            column_id='id', 
            column_sort='time_cycles', 
            default_fc_parameters=self.calc)
        print(f'Done Extracting Features in {datetime.now() - _start}')
        X_t = self._clean_features(X_t)
        return X_t

class CustomPCA(BaseEstimator, TransformerMixin):
    def __init__(self, n_components=None, random_state=None):
        self.n_components = n_components
        self.random_state = random_state
        
    def fit(self, X):
        assert 'unit' not in X.columns, "columns should be only features"
        self.ftr_columns = X.columns

        self.scaler = StandardScaler()
        X_sc = self.scaler.fit_transform(X[self.ftr_columns].values)

        self.pca = PCA(n_components=self.n_components, random_state=self.random_state)
        self.pca.fit_transform(X_sc)
        return self

    def transform(self, X):
        X_sc = self.scaler.transform(X[self.ftr_columns].values)
        X_pca = self.pca.transform(X_sc)        
        return pd.DataFrame(X_pca, index=X.index)

class TSFreshFeaturesSelector(BaseEstimator, TransformerMixin):
    def __init__(self, fdr_level=0.001):
        self.fdr_level = fdr_level

    def fit(self, X):
        rul = calculate_RUL(
            X.index.to_frame(name=['unit', 'time_cycles']).reset_index(drop=True),
            upper_threshold=135)

        X_t = select_features(
            X, rul, fdr_level=self.fdr_level
        )
        self.selected_ftr = X_t.columns
        
        print(f'Selected {len(self.selected_ftr)} out of {X.shape[1]} features: '
              f'{self.selected_ftr.to_list()}')
        return self

    def transform(self, X):
        return X[self.selected_ftr]
