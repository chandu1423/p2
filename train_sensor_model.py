import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from pathlib import Path

# Limits from frontend sliders:
# eq: 0 to 9 M
# so2: 0 to 500 kt
# thermal: 0 to 1000 °C
# uplift: 0 to 50 cm

print("Generating synthetic dataset with 5000 samples...")
np.random.seed(42)
n_samples = 5000

eq = np.random.uniform(0, 9, n_samples)
so2 = np.random.uniform(0, 500, n_samples)
thermal = np.random.uniform(0, 1000, n_samples)
uplift = np.random.uniform(0, 50, n_samples)

# We define the ground truth based on a slightly noisy version of the old static formula
# Old formula: riskScore = eq * 10 + so2 * 0.1 + thermal * 0.1 + uplift * 2
risk_score = (eq * 10) + (so2 * 0.1) + (thermal * 0.1) + (uplift * 2)

# Add some noise so the model actually has to learn non-linear patterns
noise = np.random.normal(0, 10, n_samples)
risk_score += noise

labels = []
for score in risk_score:
    if score > 150:
        labels.append("danger")
    elif score > 80:
        labels.append("warning")
    else:
        labels.append("safe")

df = pd.DataFrame({
    "eq": eq,
    "so2": so2,
    "thermal": thermal,
    "uplift": uplift,
    "risk_state": labels
})

X = df[['eq', 'so2', 'thermal', 'uplift']]
y = df['risk_state']

print("Training RandomForestClassifier...")
clf = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42)
clf.fit(X, y)

print("Training accuracy:", clf.score(X, y))

model_path = Path(__file__).parent / "sensor_model.pkl"
joblib.dump(clf, model_path)
print(f"Model saved to {model_path}")
