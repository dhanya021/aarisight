import numpy as np
import cv2
import sys
import os
sys.path.append('.')

from backend.physics_engine.feasibility_engine import analyze_design

# Use absolute path to avoid any path issues
test_image_path = os.path.join(os.getcwd(), "test_motif.png")

# Create test image
test_image = np.ones((512, 512), dtype=np.uint8) * 255  # white background

# Make zones dark
test_image[0:256, 0:256] = 10     # top-left: very dense → RED
test_image[0:256, 256:512] = 80   # top-right: dense → AMBER
test_image[256:512, 0:256] = 150  # bottom-left: medium → GREEN

# Save
cv2.imwrite(test_image_path, test_image)

# Verify it saved correctly
verify = cv2.imread(test_image_path, cv2.IMREAD_GRAYSCALE)
print(f"Image shape: {verify.shape}")
print(f"Top-left zone mean pixel value: {verify[0:256, 0:256].mean():.1f}")
print(f"Top-right zone mean pixel value: {verify[0:256, 256:512].mean():.1f}")
print(f"Bottom-right zone mean pixel value: {verify[256:512, 256:512].mean():.1f}")

# Run engine
result = analyze_design(test_image_path, "chiffon", "glass_beads")

print(f"\n{'='*40}")
print(f"FEASIBILITY SCORE: {result['feasibility_score']}%")
print(f"{'='*40}")
for zone in result['zones']:
    emoji = "🟢" if zone['label'] == "GREEN" else "🟡" if zone['label'] == "AMBER" else "🔴"
    print(f"  {emoji} {zone['zone']} | SDI: {zone['sdi']}% | FSR: {zone['fsr']} | {zone['label']}")

print("\n" + "="*40)
print("TESTING ALL FABRIC + EMBELLISHMENT COMBINATIONS")
print("="*40)

fabrics = ["silk", "chiffon", "organza", "velvet", "net"]
embellishments = ["metallic_beads", "glass_beads", "sequins", "zardosi_wire"]

for fabric in fabrics:
    print(f"\n📌 FABRIC: {fabric.upper()}")
    for emb in embellishments:
        result = analyze_design(test_image_path, fabric, emb)
        score = result['feasibility_score']
        red = sum(1 for z in result['zones'] if z['label'] == 'RED')
        amber = sum(1 for z in result['zones'] if z['label'] == 'AMBER')
        green = sum(1 for z in result['zones'] if z['label'] == 'GREEN')
        print(f"  {emb:<20} → Score: {score}% | 🔴{red} 🟡{amber} 🟢{green}")