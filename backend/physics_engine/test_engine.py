import numpy as np
import cv2
import sys
import os
sys.path.append('.')

from backend.physics_engine.feasibility_engine import analyze_design

# ── Test with real embroidery image ──
test_image_path = os.path.join(os.getcwd(), "sample_5.png")

if not os.path.exists(test_image_path):
    print("❌ sample_5.png not found — copy it to your aarisight folder first")
else:
    print(f"✅ Testing with real embroidery image: sample_5.png")
    print(f"{'='*50}")

    # Test all fabric + embellishment combinations
    fabrics = ["silk", "chiffon", "organza", "velvet", "net", "cotton", "georgette", "satin"]
    embellishments = ["metallic_beads", "glass_beads", "sequins", "zardosi_wire", "pearls", "dabka", "sitara"]

    for fabric in fabrics:
        print(f"\n📌 FABRIC: {fabric.upper()}")
        for emb in embellishments:
            result = analyze_design(test_image_path, fabric, emb)
            score = result['feasibility_score']
            red   = sum(1 for z in result['zones'] if z['label'] == 'RED')
            amber = sum(1 for z in result['zones'] if z['label'] == 'AMBER')
            green = sum(1 for z in result['zones'] if z['label'] == 'GREEN')
            print(f"  {emb:<20} → Score: {score}% | 🔴{red} 🟡{amber} 🟢{green}")

    print(f"\n{'='*50}")
    print("ZONE BREAKDOWN for SILK + METALLIC BEADS:")
    print(f"{'='*50}")
    result = analyze_design(test_image_path, "silk", "metallic_beads")
    print(f"Feasibility Score: {result['feasibility_score']}%")
    for zone in result['zones']:
        emoji = "🟢" if zone['label'] == "GREEN" else "🟡" if zone['label'] == "AMBER" else "🔴"
        print(f"  {emoji} {zone['zone']} | SDI: {zone['sdi']}% | ZWE: {zone['zwe']} | FSR: {zone['fsr']} | {zone['label']}")