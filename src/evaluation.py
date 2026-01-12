import numpy as np
import matplotlib.pyplot as plt
from sklearn.model_selection import GroupKFold, cross_validate
from .metrics import rul_metrics_scorer, plot_residuals_vs_actual

class CustomGroupKFold(GroupKFold):
    '''
    CV Splitter which drops validation records with 
    RUL values outside of test set RULs ranges
    '''
    def split(self, X, y, groups):
        splits = super().split(X, y, groups)

        for train_ind, val_ind in splits:
            yield train_ind, val_ind[(y[val_ind] > 6) & (y[val_ind] < 135)]

def evaluate(model, X, y, groups, cv, 
             scoring=['neg_root_mean_squared_error', 'neg_mean_absolute_error'], 
             n_jobs=None, 
             verbose=False):
    '''
    Evaluate a model with Cross-Validation
    '''
    cv_results = cross_validate(
        model, 
        X=X,
        y=y,
        groups=groups,
        scoring=scoring,
        cv=cv,
        return_train_score=True,
        return_estimator=True,
        n_jobs=n_jobs,
        verbose=verbose
    )
    
    for k, v in cv_results.items():
        if k.startswith('train_') or k.startswith('test_'):
            k_sp = k.split('_')
            print(f'[{k_sp[0]}] :: {" ".join(k_sp[2:])} : {np.abs(v.mean()):.2f} +- {v.std():.2f}')
    return cv_results

def test_model(model, X_test, engines, test_rul, plot_figures=False, **plot_kwargs):
    '''Evaluate on a test set'''
    # We treat the model's prediction on the last available time step as a final prediction
    # This logic assumes X_test contains all time steps for test engines
    # and we want to predict RUL based on the last observed state.
    
    # NOTE: This function assumes X_test is a DataFrame or similar that can be grouped.
    # If X_test is a numpy array (as used in notebook), this groupby might fail
    # unless 'engines' is used to index or slice it properly.
    # In the notebook: X_test_last = X_test.groupby(engines, as_index=False).last()
    # where engines was test['unit'].
    
    # We will assume caller handles preprocessing or passes appropriate data structure.
    # If X_test is already processed features (numpy array), we might need the original dataframe 
    # to group by unit. 
    # Let's check how it's used in the notebook:
    # test_model(model, features_long_h_pipe.transform(test), test['unit'], test_rul) -- this transforms test df
    
    # Revisiting notebook code:
    # def test_model(model, X_test, engines, test_rul, plot_figures=False, **plot_kwargs):
    #    X_test_last = X_test.groupby(engines, as_index=False).last()
    
    # So X_test MUST be a pandas DataFrame here.
    
    X_test_last = X_test.groupby(engines, as_index=False).last()

    if plot_figures:
        pred_rul = model.predict(X_test_last.values)
        plot_residuals_vs_actual(test_rul, pred_rul)

    return rul_metrics_scorer(model, X_test_last.values, test_rul, metrics='all')
