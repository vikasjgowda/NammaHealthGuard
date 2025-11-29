import pandas as pd
import numpy as np
import json
import joblib
from pathlib import Path
import matplotlib.pyplot as plt
import seaborn as sns
import shap
from sklearn.inspection import permutation_importance
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import warnings
warnings.filterwarnings('ignore')

class MalariaModelExplainer:
    """
    Provides comprehensive explainability analysis for malaria prediction models.
    """

    def __init__(self, data_dir='../data', models_dir='../models'):
        self.data_dir = Path(data_dir)
        self.models_dir = Path(models_dir)
        self.results_dir = self.models_dir / 'explainability_results'
        self.results_dir.mkdir(parents=True, exist_ok=True)

        # Set up plotting style
        plt.style.use('default')
        sns.set_palette("husl")

    def load_model_and_data(self, prediction_horizon='1week'):
        """Load trained model and processed data."""
        # Load model
        model_path = self.models_dir / f'best_model_{prediction_horizon}_*.joblib'
        model_files = list(self.models_dir.glob(f'best_model_{prediction_horizon}_*.joblib'))

        if not model_files:
            raise FileNotFoundError(f"No model found for {prediction_horizon} predictions")

        latest_model = max(model_files, key=lambda x: x.stat().st_mtime)
        self.model = joblib.load(latest_model)
        print(f"✅ Loaded model: {latest_model.name}")

        # Load metadata
        metadata_path = self.models_dir / f'model_metadata_{prediction_horizon}_*.json'
        metadata_files = list(self.models_dir.glob(f'model_metadata_{prediction_horizon}_*.json'))

        if not metadata_files:
            raise FileNotFoundError(f"No metadata found for {prediction_horizon} predictions")

        latest_metadata = max(metadata_files, key=lambda x: x.stat().st_mtime)
        with open(latest_metadata, 'r') as f:
            self.metadata = json.load(f)
        print(f"✅ Loaded metadata: {latest_metadata.name}")

        # Load processed data
        data_path = self.data_dir / 'processed' / 'malaria_prediction_dataset.csv'
        self.df = pd.read_csv(data_path)
        self.df['date'] = pd.to_datetime(self.df['date'])

        self.prediction_horizon = prediction_horizon
        self.feature_columns = self.metadata['feature_columns']

        return self.model, self.df

    def prepare_evaluation_data(self):
        """Prepare data for model evaluation and explainability."""
        target_col = f'target_{self.prediction_horizon}'

        # Remove rows with NaN targets
        df_clean = self.df.dropna(subset=[target_col])

        # Split features and target
        feature_cols = [col for col in self.feature_columns if col in df_clean.columns]
        X = df_clean[feature_cols]
        y = df_clean[target_col]

        # Create train/validation split (same as training)
        split_idx = int(len(X) * 0.8)
        X_train, X_val = X[:split_idx], X[split_idx:]
        y_train, y_val = y[:split_idx], y[split_idx:]

        print(f"📊 Evaluation data: {len(X)} samples")
        print(f"🏋️ Training set: {len(X_train)} samples")
        print(f"✅ Validation set: {len(X_val)} samples")

        return X_train, X_val, y_train, y_val, df_clean

    def calculate_feature_importance(self, X_train, X_val, y_train, y_val):
        """Calculate and visualize feature importance."""
        print("🔍 Calculating feature importance...")

        # Method 1: Built-in feature importance (for tree-based models)
        if hasattr(self.model, 'feature_importances_'):
            builtin_importance = self.model.feature_importances_
            feature_importance_df = pd.DataFrame({
                'feature': self.feature_columns,
                'importance': builtin_importance
            }).sort_values('importance', ascending=False)

            # Plot top 15 features
            plt.figure(figsize=(12, 8))
            top_features = feature_importance_df.head(15)
            sns.barplot(data=top_features, x='importance', y='feature')
            plt.title(f'Top 15 Feature Importance - {self.prediction_horizon} Predictions')
            plt.xlabel('Importance Score')
            plt.ylabel('Features')
            plt.tight_layout()
            plt.savefig(self.results_dir / f'feature_importance_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
            plt.close()

            print("💾 Saved feature importance plot")

        # Method 2: Permutation importance
        print("🔄 Calculating permutation importance...")
        perm_importance = permutation_importance(
            self.model, X_val, y_val,
            n_repeats=5,
            random_state=42,
            scoring='neg_mean_absolute_error'
        )

        perm_importance_df = pd.DataFrame({
            'feature': self.feature_columns,
            'importance_mean': perm_importance.importances_mean,
            'importance_std': perm_importance.importances_std
        }).sort_values('importance_mean', ascending=False)

        # Plot permutation importance
        plt.figure(figsize=(12, 8))
        top_perm_features = perm_importance_df.head(15)
        plt.errorbar(top_perm_features['importance_mean'], range(len(top_perm_features)),
                    xerr=top_perm_features['importance_std'], fmt='o', capsize=5)
        plt.yticks(range(len(top_perm_features)), top_perm_features['feature'])
        plt.title(f'Permutation Feature Importance - {self.prediction_horizon} Predictions')
        plt.xlabel('Importance (Mean ± Std)')
        plt.tight_layout()
        plt.savefig(self.results_dir / f'permutation_importance_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
        plt.close()

        return feature_importance_df, perm_importance_df

    def perform_shap_analysis(self, X_train, X_val, max_evals=100):
        """Perform SHAP analysis for model explainability."""
        print("🔮 Performing SHAP analysis...")

        try:
            # Use a subset of data for SHAP to avoid computational issues
            n_samples = min(100, len(X_val))  # Use up to 100 samples for SHAP
            X_shap = X_val.sample(n=n_samples, random_state=42)

            # Create SHAP explainer
            if hasattr(self.model, 'predict'):
                explainer = shap.Explainer(self.model.predict, X_shap)
                shap_values = explainer(X_shap, max_evals=max_evals)

                # Summary plot
                plt.figure(figsize=(12, 8))
                shap.summary_plot(shap_values, X_shap, show=False, max_display=15)
                plt.title(f'SHAP Summary Plot - {self.prediction_horizon} Predictions')
                plt.tight_layout()
                plt.savefig(self.results_dir / f'shap_summary_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
                plt.close()

                # Bar plot of mean absolute SHAP values
                plt.figure(figsize=(12, 8))
                shap.summary_plot(shap_values, X_shap, plot_type='bar', show=False, max_display=15)
                plt.title(f'SHAP Feature Importance - {self.prediction_horizon} Predictions')
                plt.tight_layout()
                plt.savefig(self.results_dir / f'shap_bar_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
                plt.close()

                print("💾 Saved SHAP analysis plots")

                # Calculate feature importance from SHAP
                shap_importance = np.abs(shap_values.values).mean(axis=0)
                shap_df = pd.DataFrame({
                    'feature': X_shap.columns,
                    'shap_importance': shap_importance
                }).sort_values('shap_importance', ascending=False)

                return shap_df, shap_values

        except Exception as e:
            print(f"⚠️ SHAP analysis failed: {str(e)}")
            return None, None

    def analyze_predictions_vs_actuals(self, X_val, y_val, df_clean):
        """Analyze prediction performance and create diagnostic plots."""
        print("📈 Analyzing predictions vs actuals...")

        # Make predictions
        y_pred = self.model.predict(X_val)

        # Calculate metrics
        mae = mean_absolute_error(y_val, y_pred)
        rmse = np.sqrt(mean_squared_error(y_val, y_pred))
        r2 = r2_score(y_val, y_pred)

        print("📊 Prediction Performance Metrics:")
        print(f"MAE: {mae:.4f}")
        print(f"RMSE: {rmse:.4f}")
        print(f"R²: {r2:.4f}")

        # Scatter plot: Predicted vs Actual
        plt.figure(figsize=(10, 6))
        plt.scatter(y_val, y_pred, alpha=0.6, edgecolors='w', linewidth=0.5)
        plt.plot([y_val.min(), y_val.max()], [y_val.min(), y_val.max()], 'r--', linewidth=2)
        plt.xlabel('Actual Cases')
        plt.ylabel('Predicted Cases')
        plt.title(f'Predicted vs Actual Cases - {self.prediction_horizon} Predictions')
        plt.grid(True, alpha=0.3)
        plt.tight_layout()
        plt.savefig(self.results_dir / f'predictions_scatter_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
        plt.close()

        # Residuals plot
        residuals = y_pred - y_val
        plt.figure(figsize=(10, 6))
        plt.scatter(y_pred, residuals, alpha=0.6, edgecolors='w', linewidth=0.5)
        plt.axhline(y=0, color='r', linestyle='--', linewidth=2)
        plt.xlabel('Predicted Cases')
        plt.ylabel('Residuals')
        plt.title(f'Residuals Plot - {self.prediction_horizon} Predictions')
        plt.grid(True, alpha=0.3)
        plt.tight_layout()
        plt.savefig(self.results_dir / f'residuals_plot_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
        plt.close()

        # Distribution of residuals
        plt.figure(figsize=(10, 6))
        plt.hist(residuals, bins=30, alpha=0.7, edgecolor='black')
        plt.xlabel('Residuals')
        plt.ylabel('Frequency')
        plt.title(f'Residuals Distribution - {self.prediction_horizon} Predictions')
        plt.grid(True, alpha=0.3)
        plt.tight_layout()
        plt.savefig(self.results_dir / f'residuals_dist_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
        plt.close()

        print("💾 Saved prediction analysis plots")

        return {
            'mae': mae,
            'rmse': rmse,
            'r2': r2,
            'predictions': y_pred,
            'actuals': y_val,
            'residuals': residuals
        }

    def analyze_temporal_patterns(self, df_clean):
        """Analyze how predictions perform across different time periods."""
        print("📅 Analyzing temporal patterns...")

        df_clean = df_clean.copy()
        df_clean['month'] = df_clean['date'].dt.month
        df_clean['year'] = df_clean['date'].dt.year

        # Make predictions for the entire dataset
        feature_cols = [col for col in self.feature_columns if col in df_clean.columns]
        X_full = df_clean[feature_cols]
        df_clean['predictions'] = self.model.predict(X_full)

        # Monthly performance
        monthly_perf = []
        for month in range(1, 13):
            month_data = df_clean[df_clean['month'] == month]
            if len(month_data) > 0:
                mae = mean_absolute_error(month_data['cases'], month_data['predictions'])
                mean_actual = month_data['cases'].mean()
                mean_pred = month_data['predictions'].mean()

                monthly_perf.append({
                    'month': month,
                    'mae': mae,
                    'mean_actual': mean_actual,
                    'mean_pred': mean_pred,
                    'sample_count': len(month_data)
                })

        monthly_df = pd.DataFrame(monthly_perf)

        # Plot monthly performance
        fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 8))

        # MAE by month
        ax1.bar(monthly_df['month'], monthly_df['mae'], alpha=0.7)
        ax1.set_xlabel('Month')
        ax1.set_ylabel('MAE')
        ax1.set_title(f'Monthly MAE - {self.prediction_horizon} Predictions')
        ax1.grid(True, alpha=0.3)

        # Mean cases by month
        ax2.plot(monthly_df['month'], monthly_df['mean_actual'], 'b-o', label='Actual', linewidth=2)
        ax2.plot(monthly_df['month'], monthly_df['mean_pred'], 'r-s', label='Predicted', linewidth=2)
        ax2.set_xlabel('Month')
        ax2.set_ylabel('Mean Cases')
        ax2.set_title(f'Monthly Mean Cases - {self.prediction_horizon} Predictions')
        ax2.legend()
        ax2.grid(True, alpha=0.3)

        plt.tight_layout()
        plt.savefig(self.results_dir / f'monthly_analysis_{self.prediction_horizon}.png', dpi=300, bbox_inches='tight')
        plt.close()

        print("💾 Saved temporal analysis plots")

        return monthly_df

    def generate_comprehensive_report(self):
        """Generate a comprehensive explainability report."""
        print("📋 Generating comprehensive explainability report...")

        # Load model and data
        self.load_model_and_data()
        X_train, X_val, y_train, y_val, df_clean = self.prepare_evaluation_data()

        # Perform analyses
        feature_imp, perm_imp = self.calculate_feature_importance(X_train, X_val, y_train, y_val)
        shap_df, shap_values = self.perform_shap_analysis(X_train, X_val)
        pred_metrics = self.analyze_predictions_vs_actuals(X_val, y_val, df_clean)
        monthly_analysis = self.analyze_temporal_patterns(df_clean)

        # Compile report
        report = {
            'prediction_horizon': self.prediction_horizon,
            'model_info': {
                'type': type(self.model).__name__,
                'best_params': self.metadata['metrics'][self.metadata['best_model_name']].get('best_params', {})
            },
            'performance_metrics': {
                'mae': pred_metrics['mae'],
                'rmse': pred_metrics['rmse'],
                'r2': pred_metrics['r2']
            },
            'feature_analysis': {
                'top_builtin_features': feature_imp.head(10).to_dict('records') if feature_imp is not None else None,
                'top_permutation_features': perm_imp.head(10).to_dict('records'),
                'top_shap_features': shap_df.head(10).to_dict('records') if shap_df is not None else None
            },
            'temporal_analysis': monthly_analysis.to_dict('records'),
            'insights': self._generate_insights(feature_imp, perm_imp, shap_df, pred_metrics, monthly_analysis),
            'recommendations': self._generate_recommendations(pred_metrics, monthly_analysis)
        }

        # Save report
        report_path = self.results_dir / f'explainability_report_{self.prediction_horizon}.json'
        with open(report_path, 'w') as f:
            json.dump(report, f, indent=2, default=str)

        print(f"💾 Saved comprehensive report to {report_path}")

        return report

    def _generate_insights(self, feature_imp, perm_imp, shap_df, pred_metrics, monthly_analysis):
        """Generate key insights from the analysis."""
        insights = []

        # Performance insights
        if pred_metrics['mae'] < 1.0:
            insights.append("Excellent prediction accuracy with MAE < 1 case")
        elif pred_metrics['mae'] < 5.0:
            insights.append("Good prediction accuracy with MAE < 5 cases")
        else:
            insights.append("Prediction accuracy needs improvement")

        # Feature insights
        if perm_imp is not None and len(perm_imp) > 0:
            top_feature = perm_imp.iloc[0]['feature']
            insights.append(f"Most important feature: {top_feature}")

            # Check if lag features are important
            lag_features = [f for f in perm_imp.head(5)['feature'].values if 'lag' in f]
            if lag_features:
                insights.append(f"Lag features are crucial: {', '.join(lag_features[:3])}")

        # Temporal insights
        if len(monthly_analysis) > 0:
            monsoon_months = monthly_analysis[monthly_analysis['month'].isin([6, 7, 8, 9])]
            if len(monsoon_months) > 0:
                avg_monsoon_mae = monsoon_months['mae'].mean()
                insights.append(f"Average monsoon MAE: {avg_monsoon_mae:.2f}")
        # Weather insights
        weather_features = ['temperature', 'humidity', 'rainfall', 'pressure', 'wind_speed']
        weather_in_top = any(any(wf in row['feature'] for wf in weather_features)
                           for _, row in perm_imp.head(10).iterrows())
        if weather_in_top:
            insights.append("Weather features are significant predictors of malaria cases")

        return insights

    def _generate_recommendations(self, pred_metrics, monthly_analysis):
        """Generate recommendations based on analysis."""
        recommendations = []

        # Performance-based recommendations
        if pred_metrics['r2'] < 0.5:
            recommendations.append("Consider collecting more data or engineering additional features")
            recommendations.append("Try ensemble methods or different algorithms")

        # Temporal recommendations
        high_error_months = monthly_analysis[monthly_analysis['mae'] > pred_metrics['mae'] * 1.5]
        if len(high_error_months) > 0:
            months = high_error_months['month'].tolist()
            recommendations.append(f"Focus on improving predictions for months: {months}")

        # Feature recommendations
        recommendations.append("Monitor weather patterns closely during monsoon season")
        recommendations.append("Consider adding healthcare facility density as a feature")
        recommendations.append("Evaluate model performance monthly and retrain as needed")

        return recommendations

    def run_full_analysis(self, prediction_horizon='1week'):
        """Run complete explainability analysis for specified prediction horizon."""
        print(f"🚀 Starting Explainability Analysis for {prediction_horizon} Predictions")
        print("=" * 70)

        self.prediction_horizon = prediction_horizon
        report = self.generate_comprehensive_report()

        print("\n🎯 Key Insights:")
        for insight in report['insights']:
            print(f"• {insight}")

        print("\n💡 Recommendations:")
        for rec in report['recommendations']:
            print(f"• {rec}")

        print(f"\n📁 All results saved to: {self.results_dir}")

        return report


if __name__ == "__main__":
    # Example usage
    explainer = MalariaModelExplainer()

    print("🔍 Running Explainability Analysis for 1-week Predictions")
    report_1week = explainer.run_full_analysis('1week')

    print("\n" + "=" * 70)
    print("🔍 Running Explainability Analysis for 2-week Predictions")
    report_2week = explainer.run_full_analysis('2week')

    print("\n✅ Explainability analysis complete!")
    print("📊 Generated plots and reports in models/explainability_results/")
