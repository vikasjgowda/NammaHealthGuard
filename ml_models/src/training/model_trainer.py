import pandas as pd
import numpy as np
import json
import os
from pathlib import Path
import joblib
from datetime import datetime
from sklearn.model_selection import TimeSeriesSplit, GridSearchCV
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
import warnings
warnings.filterwarnings('ignore')

class MalariaModelTrainer:
    """
    Trains and evaluates multiple ML models for malaria prediction.
    """

    def __init__(self, data_dir='../data', models_dir='../models'):
        self.data_dir = Path(data_dir)
        self.models_dir = Path(models_dir)
        self.models_dir.mkdir(parents=True, exist_ok=True)

        # Model configurations (starting with sklearn models, can add XGBoost/LightGBM later)
        self.models_config = {
            'random_forest': {
                'model': RandomForestRegressor,
                'params': {
                    'n_estimators': [50, 100, 150],  # Reduced for faster training
                    'max_depth': [10, 15, None],
                    'min_samples_split': [2, 5],
                    'min_samples_leaf': [1, 2],
                    'max_features': ['sqrt', 'log2']
                }
            }
        }

        # Try to add XGBoost and LightGBM if available
        try:
            import xgboost as xgb
            self.models_config['xgboost'] = {
                'model': xgb.XGBRegressor,
                'params': {
                    'n_estimators': [50, 100, 150],
                    'max_depth': [3, 5, 7],
                    'learning_rate': [0.1, 0.2],
                    'subsample': [0.8, 0.9]
                }
            }
        except ImportError:
            print("⚠️ XGBoost not available, skipping...")

        try:
            import lightgbm as lgb
            self.models_config['lightgbm'] = {
                'model': lgb.LGBMRegressor,
                'params': {
                    'n_estimators': [50, 100, 150],
                    'max_depth': [3, 5, 7],
                    'learning_rate': [0.1, 0.2],
                    'subsample': [0.8, 0.9]
                }
            }
        except ImportError:
            print("⚠️ LightGBM not available, skipping...")

        self.feature_columns = None
        self.target_columns = ['target_1week', 'target_2week']
        self.results = {}

    def load_processed_data(self):
        """Load the processed dataset."""
        data_path = self.data_dir / 'processed' / 'malaria_prediction_dataset.csv'
        df = pd.read_csv(data_path)

        # Convert date column
        df['date'] = pd.to_datetime(df['date'])

        # Sort by ward and date
        df = df.sort_values(['ward_id', 'date']).reset_index(drop=True)

        return df

    def prepare_features_and_targets(self, df, prediction_horizon='1week'):
        """
        Prepare features and targets for training.

        Args:
            df: Processed dataframe
            prediction_horizon: '1week' or '2week'
        """
        target_col = f'target_{prediction_horizon}'

        # Features to exclude from training
        exclude_cols = ['date', 'ward_id', 'cases', 'target_1week', 'target_2week', 'risk_level',
                       'rainfall_intensity', 'temperature_category', 'humidity_category',
                       'temp_humidity_interaction', 'rainfall_elevation_interaction']

        # Get feature columns
        feature_cols = [col for col in df.columns if col not in exclude_cols and not pd.isna(df[col]).all()]

        # Remove rows with NaN targets
        df_clean = df.dropna(subset=[target_col])

        X = df_clean[feature_cols]
        y = df_clean[target_col]

        print(f"Features: {len(feature_cols)}")
        print(f"Samples: {len(X)}")
        print(f"Target range: {y.min():.1f} - {y.max():.1f}")

        self.feature_columns = feature_cols

        return X, y, df_clean

    def train_single_model(self, model_name, model_class, X_train, y_train, X_val, y_val):
        """Train a single model with hyperparameter tuning."""
        print(f"\n🏃 Training {model_name}...")

        # Time series cross-validation
        tscv = TimeSeriesSplit(n_splits=3)

        # Grid search with time series CV
        grid_search = GridSearchCV(
            model_class(random_state=42),
            self.models_config[model_name]['params'],
            cv=tscv,
            scoring='neg_mean_absolute_error',
            n_jobs=-1,
            verbose=1
        )

        # Fit the model
        grid_search.fit(X_train, y_train)

        # Get best model
        best_model = grid_search.best_estimator_

        # Predictions
        y_pred_train = best_model.predict(X_train)
        y_pred_val = best_model.predict(X_val)

        # Calculate metrics
        metrics = {
            'best_params': grid_search.best_params_,
            'train_mae': mean_absolute_error(y_train, y_pred_train),
            'train_rmse': np.sqrt(mean_squared_error(y_train, y_pred_train)),
            'train_r2': r2_score(y_train, y_pred_train),
            'val_mae': mean_absolute_error(y_val, y_pred_val),
            'val_rmse': np.sqrt(mean_squared_error(y_val, y_pred_val)),
            'val_r2': r2_score(y_val, y_pred_val)
        }

        print(f"✅ {model_name} trained!")
        print(".3f")
        print(".3f")

        return best_model, metrics

    def train_ensemble_model(self, models_dict, X_train, y_train, X_val, y_val):
        """Create an ensemble of the best models."""
        print("\n🎭 Training ensemble model...")

        # Get predictions from each model
        train_predictions = []
        val_predictions = []

        for model_name, model in models_dict.items():
            train_pred = model.predict(X_train)
            val_pred = model.predict(X_val)

            train_predictions.append(train_pred)
            val_predictions.append(val_pred)

        # Simple average ensemble
        ensemble_train_pred = np.mean(train_predictions, axis=0)
        ensemble_val_pred = np.mean(val_predictions, axis=0)

        # Calculate metrics
        metrics = {
            'ensemble_weights': 'equal',  # Simple average
            'train_mae': mean_absolute_error(y_train, ensemble_train_pred),
            'train_rmse': np.sqrt(mean_squared_error(y_train, ensemble_train_pred)),
            'train_r2': r2_score(y_train, ensemble_train_pred),
            'val_mae': mean_absolute_error(y_val, ensemble_val_pred),
            'val_rmse': np.sqrt(mean_squared_error(y_val, ensemble_val_pred)),
            'val_r2': r2_score(y_val, ensemble_val_pred)
        }

        print(f"✅ Ensemble model created!")
        print(".3f")
        print(".3f")

        return metrics

    def train_all_models(self, prediction_horizon='1week'):
        """Train all configured models."""
        print(f"🚀 Starting model training for {prediction_horizon} predictions...")

        # Load data
        df = self.load_processed_data()

        # Prepare features and targets
        X, y, df_clean = self.prepare_features_and_targets(df, prediction_horizon)

        # Create train/validation split (temporal)
        split_idx = int(len(X) * 0.8)
        X_train, X_val = X[:split_idx], X[split_idx:]
        y_train, y_val = y[:split_idx], y[split_idx:]

        print(f"Train set: {len(X_train)} samples")
        print(f"Validation set: {len(X_val)} samples")

        # Train individual models
        trained_models = {}
        model_metrics = {}

        for model_name, config in self.models_config.items():
            try:
                model, metrics = self.train_single_model(
                    model_name, config['model'], X_train, y_train, X_val, y_val
                )
                trained_models[model_name] = model
                model_metrics[model_name] = metrics
            except Exception as e:
                print(f"❌ Failed to train {model_name}: {str(e)}")

        # Train ensemble
        if len(trained_models) > 1:
            ensemble_metrics = self.train_ensemble_model(
                trained_models, X_train, y_train, X_val, y_val
            )
            model_metrics['ensemble'] = ensemble_metrics

        # Select best model
        best_model_name = min(model_metrics.keys(),
                            key=lambda x: model_metrics[x]['val_mae'])
        best_model = trained_models.get(best_model_name, list(trained_models.values())[0])

        # Save results
        self.results[prediction_horizon] = {
            'models': trained_models,
            'metrics': model_metrics,
            'best_model_name': best_model_name,
            'best_model': best_model,
            'feature_columns': self.feature_columns,
            'training_date': datetime.now().isoformat()
        }

        print(f"\n🏆 Best model: {best_model_name}")
        print(".3f")

        return self.results[prediction_horizon]

    def save_models(self, results, prediction_horizon):
        """Save trained models and metadata."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        # Save individual models
        for model_name, model in results['models'].items():
            model_path = self.models_dir / f"{model_name}_{prediction_horizon}_{timestamp}.joblib"
            joblib.dump(model, model_path)
            print(f"💾 Saved {model_name} model to {model_path}")

        # Save best model separately
        best_model_path = self.models_dir / f"best_model_{prediction_horizon}_{timestamp}.joblib"
        joblib.dump(results['best_model'], best_model_path)
        print(f"💾 Saved best model to {best_model_path}")

        # Save metadata
        metadata = {
            'prediction_horizon': prediction_horizon,
            'best_model_name': results['best_model_name'],
            'metrics': results['metrics'],
            'feature_columns': results['feature_columns'],
            'training_date': results['training_date'],
            'model_paths': {
                'best_model': str(best_model_path),
                'individual_models': {name: str(self.models_dir / f"{name}_{prediction_horizon}_{timestamp}.joblib")
                                    for name in results['models'].keys()}
            }
        }

        metadata_path = self.models_dir / f"model_metadata_{prediction_horizon}_{timestamp}.json"
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2, default=str)

        print(f"💾 Saved metadata to {metadata_path}")

        return metadata_path

    def evaluate_model_performance(self, results):
        """Create comprehensive model evaluation report."""
        print("\n📊 Model Performance Comparison:")

        metrics_df = []
        for model_name, metrics in results['metrics'].items():
            metrics_df.append({
                'Model': model_name,
                'Train MAE': metrics['train_mae'],
                'Train RMSE': metrics['train_rmse'],
                'Train R²': metrics['train_r2'],
                'Val MAE': metrics['val_mae'],
                'Val RMSE': metrics['val_rmse'],
                'Val R²': metrics['val_r2']
            })

        df = pd.DataFrame(metrics_df)
        df = df.round(4)

        # Print formatted table
        print(df.to_string(index=False))

        # Best model analysis
        best_model = results['best_model_name']
        best_metrics = results['metrics'][best_model]

        print(f"\n🏆 Best Model: {best_model}")
        print(".3f")
        print(".3f")
        print(".3f")

        return df

    def run_complete_training_pipeline(self):
        """Run the complete training pipeline for both prediction horizons."""
        print("🚀 Starting Complete Malaria Prediction Model Training Pipeline")
        print("=" * 60)

        # Train models for 1-week predictions
        results_1week = self.train_all_models('1week')
        self.evaluate_model_performance(results_1week)
        metadata_1week = self.save_models(results_1week, '1week')

        print("\n" + "=" * 60)

        # Train models for 2-week predictions
        results_2week = self.train_all_models('2week')
        self.evaluate_model_performance(results_2week)
        metadata_2week = self.save_models(results_2week, '2week')

        # Final summary
        print("\n🎉 Training Pipeline Complete!")
        print(f"📁 Models saved to: {self.models_dir}")
        print(f"📄 Metadata files: {metadata_1week.name}, {metadata_2week.name}")

        return {
            '1week': results_1week,
            '2week': results_2week
        }


if __name__ == "__main__":
    # Example usage
    trainer = MalariaModelTrainer()
    results = trainer.run_complete_training_pipeline()

    print("\n✅ All models trained and saved successfully!")
    print("Next steps:")
    print("1. Review model performance metrics")
    print("2. Run SHAP analysis for explainability")
    print("3. Deploy models to production API")
