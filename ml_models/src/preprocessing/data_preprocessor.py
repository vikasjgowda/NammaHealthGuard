import pandas as pd
import numpy as np
import json
import os
from datetime import datetime, timedelta
from pathlib import Path

class MalariaDataPreprocessor:
    """
    Preprocesses geospatial, meteorological, and hospital admission data
    for malaria prediction modeling.
    """

    def __init__(self, data_dir='../data'):
        self.data_dir = Path(data_dir)
        self.raw_dir = self.data_dir / 'raw'
        self.processed_dir = self.data_dir / 'processed'

        # Ensure directories exist
        self.processed_dir.mkdir(parents=True, exist_ok=True)

        # Load geospatial data
        self.wards_data = self._load_geospatial_data()

    def _load_geospatial_data(self):
        """Load ward geospatial data from GeoJSON file."""
        geojson_path = self.data_dir / 'geospatial' / 'bengaluru_wards_mock.geojson'

        with open(geojson_path, 'r') as f:
            geojson_data = json.load(f)

        wards_data = {}
        for feature in geojson_data['features']:
            ward_id = feature['properties']['ward_id']
            wards_data[ward_id] = feature['properties']

        return wards_data

    def load_hospital_data(self, file_path=None):
        """Load hospital admission data from CSV file."""
        if file_path is None:
            file_path = self.data_dir / 'hospital' / 'malaria_cases_mock.csv'

        df = pd.read_csv(file_path)
        df['date'] = pd.to_datetime(df['date'])

        # Group by ward and date to get total cases per ward per day
        daily_cases = df.groupby(['date', 'ward_id'])['cases'].sum().reset_index()

        return daily_cases

    def generate_weather_data(self, start_date, end_date, ward_ids=None):
        """Generate mock weather data for given date range and wards."""
        if ward_ids is None:
            ward_ids = list(self.wards_data.keys())

        weather_data = []

        current_date = start_date
        while current_date <= end_date:
            for ward_id in ward_ids:
                # Base weather conditions vary by ward characteristics
                ward_info = self.wards_data[ward_id]
                elevation_factor = ward_info['elevation'] / 1000  # Elevation in km
                water_proximity = ward_info['water_body_proximity']

                # Seasonal patterns
                month = current_date.month
                is_monsoon = month in [6, 7, 8, 9]

                # Temperature: cooler at higher elevations, varies by season
                base_temp = 25 + (is_monsoon * -2) - (elevation_factor * 2)
                temperature = base_temp + np.random.normal(0, 3)

                # Humidity: higher during monsoon, affected by water proximity
                base_humidity = 50 + (is_monsoon * 20) + (water_proximity * 15)
                humidity = min(95, max(30, base_humidity + np.random.normal(0, 8)))

                # Rainfall: much higher during monsoon, affected by water proximity
                if is_monsoon:
                    rainfall = np.random.exponential(8) * (1 + water_proximity)
                else:
                    rainfall = np.random.exponential(1) * (0.5 + water_proximity * 0.5)

                # Pressure: slightly lower at higher elevations
                pressure = 1013 - (elevation_factor * 10) + np.random.normal(0, 5)

                # Wind speed: varies randomly
                wind_speed = 1 + np.random.exponential(1.5)

                weather_data.append({
                    'date': current_date,
                    'ward_id': ward_id,
                    'temperature': round(temperature, 1),
                    'humidity': round(humidity, 1),
                    'rainfall': round(rainfall, 2),
                    'pressure': round(pressure, 1),
                    'wind_speed': round(wind_speed, 1),
                    'elevation': ward_info['elevation'],
                    'water_body_proximity': water_proximity,
                    'population_density': ward_info['population_density']
                })

            current_date += timedelta(days=1)

        return pd.DataFrame(weather_data)

    def create_feature_engineering(self, df):
        """Create additional features for ML modeling."""
        df = df.copy()
        df['date'] = pd.to_datetime(df['date'])

        # Sort by ward and date
        df = df.sort_values(['ward_id', 'date'])

        # Rolling statistics for weather variables (7-day and 14-day windows)
        weather_vars = ['temperature', 'humidity', 'rainfall', 'pressure', 'wind_speed']

        for var in weather_vars:
            # 7-day rolling averages
            df[f'{var}_7d_avg'] = df.groupby('ward_id')[var].rolling(7, min_periods=1).mean().reset_index(0, drop=True)

            # 14-day rolling averages
            df[f'{var}_14d_avg'] = df.groupby('ward_id')[var].rolling(14, min_periods=1).mean().reset_index(0, drop=True)

            # Rolling standard deviations (variability)
            df[f'{var}_7d_std'] = df.groupby('ward_id')[var].rolling(7, min_periods=1).std().reset_index(0, drop=True)

        # Lag features for cases (previous weeks)
        for lag in [1, 2, 3, 4, 7, 14]:
            df[f'cases_lag_{lag}d'] = df.groupby('ward_id')['cases'].shift(lag).fillna(0)

        # Seasonal indicators
        df['month'] = df['date'].dt.month
        df['is_monsoon'] = df['month'].isin([6, 7, 8, 9]).astype(int)
        df['is_summer'] = df['month'].isin([3, 4, 5]).astype(int)
        df['is_winter'] = df['month'].isin([12, 1, 2]).astype(int)

        # Day of week (0=Monday, 6=Sunday)
        df['day_of_week'] = df['date'].dt.dayofweek

        # Weekend indicator
        df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)

        # Rainfall intensity categories
        df['rainfall_intensity'] = pd.cut(df['rainfall'],
                                        bins=[-np.inf, 0.1, 2.5, 15, np.inf],
                                        labels=['no_rain', 'light', 'moderate', 'heavy'])

        # Temperature categories
        df['temperature_category'] = pd.cut(df['temperature'],
                                          bins=[-np.inf, 20, 25, 30, np.inf],
                                          labels=['cool', 'mild', 'warm', 'hot'])

        # Humidity categories
        df['humidity_category'] = pd.cut(df['humidity'],
                                       bins=[-np.inf, 40, 60, 80, np.inf],
                                       labels=['dry', 'moderate', 'humid', 'very_humid'])

        # Interaction features
        df['temp_humidity_interaction'] = df['temperature'] * df['humidity'] / 100
        df['rainfall_elevation_interaction'] = df['rainfall'] * df['elevation'] / 1000

        return df

    def create_target_variables(self, df):
        """Create target variables for prediction."""
        df = df.copy()

        # 1-week ahead prediction
        df['target_1week'] = df.groupby('ward_id')['cases'].shift(-7)

        # 2-week ahead prediction
        df['target_2week'] = df.groupby('ward_id')['cases'].shift(-14)

        # Risk level classification (0-4 scale based on cases)
        conditions = [
            (df['cases'] == 0),
            (df['cases'] <= 5),
            (df['cases'] <= 15),
            (df['cases'] <= 30),
            (df['cases'] > 30)
        ]
        choices = [0, 1, 2, 3, 4]  # 0=no risk, 4=very high risk
        df['risk_level'] = np.select(conditions, choices, default=0)

        return df

    def handle_missing_values(self, df):
        """Handle missing values in the dataset."""
        df = df.copy()

        # Forward fill for weather data (use last known value)
        weather_cols = ['temperature', 'humidity', 'rainfall', 'pressure', 'wind_speed']
        df[weather_cols] = df.groupby('ward_id')[weather_cols].fillna(method='ffill')

        # Fill remaining NaN with median values
        for col in weather_cols:
            df[col] = df[col].fillna(df[col].median())

        # Fill lag features with 0 (no previous cases)
        lag_cols = [col for col in df.columns if col.startswith('cases_lag_')]
        df[lag_cols] = df[lag_cols].fillna(0)

        return df

    def normalize_features(self, df, exclude_cols=None):
        """Normalize numerical features."""
        if exclude_cols is None:
            exclude_cols = ['date', 'ward_id', 'cases', 'target_1week', 'target_2week', 'risk_level']

        # Get numerical columns to normalize
        numerical_cols = df.select_dtypes(include=[np.number]).columns
        numerical_cols = [col for col in numerical_cols if col not in exclude_cols]

        # Store normalization parameters
        self.norm_params = {}
        df_normalized = df.copy()

        for col in numerical_cols:
            mean_val = df[col].mean()
            std_val = df[col].std()

            if std_val > 0:  # Avoid division by zero
                df_normalized[col] = (df[col] - mean_val) / std_val
                self.norm_params[col] = {'mean': mean_val, 'std': std_val}
            else:
                df_normalized[col] = 0
                self.norm_params[col] = {'mean': mean_val, 'std': 1}

        return df_normalized

    def preprocess_all_data(self, start_date=None, end_date=None, save_to_file=True):
        """
        Complete preprocessing pipeline: load data, merge, engineer features,
        handle missing values, and normalize.
        """
        if start_date is None:
            start_date = datetime(2022, 1, 1)
        if end_date is None:
            end_date = datetime(2024, 12, 31)

        print("🔄 Loading hospital admission data...")
        hospital_data = self.load_hospital_data()

        print("🌤️ Generating weather data...")
        weather_data = self.generate_weather_data(start_date, end_date)

        print("🔗 Merging datasets...")
        # Merge hospital and weather data
        merged_data = pd.merge(
            weather_data,
            hospital_data,
            on=['date', 'ward_id'],
            how='left'
        ).fillna({'cases': 0, 'severity': 'none'})

        print("⚙️ Engineering features...")
        feature_data = self.create_feature_engineering(merged_data)

        print("🎯 Creating target variables...")
        target_data = self.create_target_variables(feature_data)

        print("🧹 Handling missing values...")
        clean_data = self.handle_missing_values(target_data)

        print("📊 Normalizing features...")
        normalized_data = self.normalize_features(clean_data)

        if save_to_file:
            output_path = self.processed_dir / 'malaria_prediction_dataset.csv'
            normalized_data.to_csv(output_path, index=False)
            print(f"💾 Dataset saved to {output_path}")

            # Save normalization parameters
            norm_params_path = self.processed_dir / 'normalization_params.json'
            with open(norm_params_path, 'w') as f:
                json.dump(self.norm_params, f, indent=2, default=str)
            print(f"💾 Normalization parameters saved to {norm_params_path}")

        print("✅ Preprocessing complete!")
        print(f"📈 Dataset shape: {normalized_data.shape}")
        print(f"🏥 Wards included: {normalized_data['ward_id'].nunique()}")
        print(f"📅 Date range: {normalized_data['date'].min()} to {normalized_data['date'].max()}")

        return normalized_data

    def get_train_test_split(self, df, test_size=0.2, val_size=0.1):
        """Split data into train, validation, and test sets."""
        df = df.sort_values(['ward_id', 'date'])

        # Group by ward to maintain temporal order
        train_dfs = []
        val_dfs = []
        test_dfs = []

        for ward_id, ward_data in df.groupby('ward_id'):
            n_samples = len(ward_data)
            n_test = int(n_samples * test_size)
            n_val = int(n_samples * val_size)
            n_train = n_samples - n_test - n_val

            train_dfs.append(ward_data.iloc[:n_train])
            val_dfs.append(ward_data.iloc[n_train:n_train+n_val])
            test_dfs.append(ward_data.iloc[n_train+n_val:])

        train_df = pd.concat(train_dfs, ignore_index=True)
        val_df = pd.concat(val_dfs, ignore_index=True)
        test_df = pd.concat(test_dfs, ignore_index=True)

        return train_df, val_df, test_df


if __name__ == "__main__":
    # Example usage
    preprocessor = MalariaDataPreprocessor()

    # Process all data
    dataset = preprocessor.preprocess_all_data()

    # Create train/test split
    train_df, val_df, test_df = preprocessor.get_train_test_split(dataset)

    print("\n📊 Data Split Summary:")
    print(f"Training: {len(train_df)} samples")
    print(f"Validation: {len(val_df)} samples")
    print(f"Test: {len(test_df)} samples")
