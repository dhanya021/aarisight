import numpy as np
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score
import seaborn as sns
import matplotlib.pyplot as plt

# 1. Replace y_true and y_pred with your model's actual test outputs
classes = ['Silk', 'Cotton', 'Net', 'Georgette', 'Velvet']

# Example: Load from your saved numpy/csv files
# y_true = np.load('fabric_y_true.npy')
# y_pred = np.load('fabric_y_pred.npy')

# Print full Precision, Recall, F1 table for Table 8.3
print("=== Fabric Classification Report ===")
print(classification_report(y_true, y_pred, target_names=classes, digits=4))

# Generate and save Confusion Matrix for Section 8.5 / 8.10
cm = confusion_matrix(y_true, y_pred)
plt.figure(figsize=(7, 5))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=classes, yticklabels=classes)
plt.title('AariSight Base Fabric Confusion Matrix')
plt.ylabel('Actual Fabric')
plt.xlabel('Predicted Fabric')
plt.tight_layout()
plt.savefig('fabric_confusion_matrix.png', dpi=300)
print("Saved fabric_confusion_matrix.png")