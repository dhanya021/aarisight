import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
import os
import sys
sys.path.append('.')

from backend.physics_engine.feasibility_engine import analyze_design

# ── IEEE Style Config ──
plt.rcParams.update({
    'font.family': 'Arial',
    'font.size': 10,
    'axes.titlesize': 11,
    'axes.labelsize': 10,
    'xtick.labelsize': 9,
    'ytick.labelsize': 9,
    'axes.linewidth': 0.8,
    'grid.linewidth': 0.5,
    'grid.alpha': 0.4,
    'grid.color': '#cccccc',
    'figure.facecolor': 'white',
    'axes.facecolor': 'white',
    'savefig.facecolor': 'white',
    'savefig.dpi': 300,
    'savefig.bbox': 'tight',
})

IMAGE_PATH = "sample_5.png"
FABRICS = ["silk", "chiffon", "organza", "velvet", "net", "cotton", "georgette", "satin"]
EMBELLISHMENTS = ["metallic_beads", "glass_beads", "sequins", "zardosi_wire", "pearls", "dabka", "sitara"]

os.makedirs("results_graphs", exist_ok=True)

# IEEE color palette — subtle, print-friendly
C_GREEN = '#4a7c59'
C_AMBER = '#b5832a'
C_RED   = '#8b3a3a'
C_BLUE  = '#2c5f8a'
C_GRAY  = '#555555'

def ieee_color(score):
    if score >= 75: return C_GREEN
    if score >= 50: return C_AMBER
    return C_RED

# ══════════════════════════════════════
# GRAPH 1 — Feasibility Score by Fabric
# ══════════════════════════════════════
scores = []
for fabric in FABRICS:
    result = analyze_design(IMAGE_PATH, fabric, "metallic_beads")
    scores.append(result['feasibility_score'])

fig, ax = plt.subplots(figsize=(7, 4))
colors = [ieee_color(s) for s in scores]
bars = ax.bar(FABRICS, scores, color=colors, edgecolor='black', linewidth=0.6, width=0.6)
ax.axhline(y=75, color=C_GREEN, linestyle='--', linewidth=0.8, label='Safe threshold (75%)')
ax.axhline(y=50, color=C_AMBER, linestyle=':', linewidth=0.8, label='Warning threshold (50%)')
ax.set_title('Fig. 8.1:    Feasibility Score by Fabric Type (Metallic Beads)', fontsize=11)
ax.set_xlabel('Fabric Type')
ax.set_ylabel('Feasibility Score (%)')
ax.set_ylim(0, 115)
ax.grid(axis='y')
ax.legend(fontsize=8, framealpha=0.8)
for bar, score in zip(bars, scores):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 1.5,
            f'{score:.0f}%', ha='center', va='bottom', fontsize=8)
plt.tight_layout()
plt.savefig('results_graphs/graph1_fabric_feasibility.png')
plt.close()
print("✅ Graph 1 saved")

# ══════════════════════════════════════
# GRAPH 2 — Feasibility Score by Embellishment
# ══════════════════════════════════════
emb_scores = []
for emb in EMBELLISHMENTS:
    result = analyze_design(IMAGE_PATH, "silk", emb)
    emb_scores.append(result['feasibility_score'])

fig, ax = plt.subplots(figsize=(7, 4))
colors = [ieee_color(s) for s in emb_scores]
bars = ax.bar(EMBELLISHMENTS, emb_scores, color=colors, edgecolor='black', linewidth=0.6, width=0.6)
ax.axhline(y=75, color=C_GREEN, linestyle='--', linewidth=0.8, label='Safe threshold (75%)')
ax.axhline(y=50, color=C_AMBER, linestyle=':', linewidth=0.8, label='Warning threshold (50%)')
ax.set_title('Fig. 8.2: Feasibility Score by Embellishment Type (Silk)', fontsize=11)
ax.set_xlabel('Embellishment Type')
ax.set_ylabel('Feasibility Score (%)')
ax.set_ylim(0, 115)
ax.grid(axis='y')
ax.legend(fontsize=8, framealpha=0.8)
plt.xticks(rotation=20, ha='right')
for bar, score in zip(bars, emb_scores):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 1.5,
            f'{score:.0f}%', ha='center', va='bottom', fontsize=8)
plt.tight_layout()
plt.savefig('results_graphs/graph2_embellishment_feasibility.png')
plt.close()
print("✅ Graph 2 saved")

# ══════════════════════════════════════
# GRAPH 3 — Compatibility Matrix Heatmap
# ══════════════════════════════════════
matrix = []
for fabric in FABRICS:
    row = []
    for emb in EMBELLISHMENTS:
        result = analyze_design(IMAGE_PATH, fabric, emb)
        row.append(result['feasibility_score'])
    matrix.append(row)

matrix = np.array(matrix)

fig, ax = plt.subplots(figsize=(9, 5.5))
im = ax.imshow(matrix, cmap='RdYlGn', aspect='auto', vmin=0, vmax=100)
cbar = plt.colorbar(im, ax=ax, shrink=0.8)
cbar.set_label('Feasibility Score (%)', fontsize=9)
cbar.ax.tick_params(labelsize=8)
ax.set_xticks(range(len(EMBELLISHMENTS)))
ax.set_xticklabels(EMBELLISHMENTS, rotation=25, ha='right', fontsize=8)
ax.set_yticks(range(len(FABRICS)))
ax.set_yticklabels(FABRICS, fontsize=9)
ax.set_title('Fig. 8.3: Material-Embellishment Compatibility Matrix (%)', fontsize=11)
for i in range(len(FABRICS)):
    for j in range(len(EMBELLISHMENTS)):
        ax.text(j, i, f'{matrix[i,j]:.0f}',
                ha='center', va='center', fontsize=8,
                color='white' if matrix[i,j] < 35 or matrix[i,j] > 75 else 'black')
plt.tight_layout()
plt.savefig('results_graphs/graph3_compatibility_matrix.png')
plt.close()
print("✅ Graph 3 saved")

# ══════════════════════════════════════
# GRAPH 4 — Zone Risk Distribution
# ══════════════════════════════════════
result = analyze_design(IMAGE_PATH, "silk", "metallic_beads")
green = sum(1 for z in result['zones'] if z['label'] == 'GREEN')
amber = sum(1 for z in result['zones'] if z['label'] == 'AMBER')
red   = sum(1 for z in result['zones'] if z['label'] == 'RED')

fig, ax = plt.subplots(figsize=(5.5, 5))
sizes  = [green, amber, red]
labels = [f'GREEN — Safe\n({green} zones)', f'AMBER — Warning\n({amber} zones)', f'RED — Infeasible\n({red} zones)']
colors = [C_GREEN, C_AMBER, C_RED]
wedges, texts, autotexts = ax.pie(
    sizes, labels=labels, colors=colors,
    autopct='%1.1f%%', startangle=140,
    wedgeprops={'edgecolor': 'white', 'linewidth': 1.2},
    textprops={'fontsize': 9}
)
for at in autotexts:
    at.set_fontsize(9)
    at.set_color('white')
ax.set_title('Fig. 8.4: Zone Risk Distribution\n(Silk + Metallic Beads)', fontsize=11)
plt.tight_layout()
plt.savefig('results_graphs/graph4_zone_distribution.png')
plt.close()
print("✅ Graph 4 saved")

# ══════════════════════════════════════
# GRAPH 5 — FSR Distribution Histogram
# ══════════════════════════════════════
all_fsr = []
for fabric in FABRICS:
    for emb in EMBELLISHMENTS:
        result = analyze_design(IMAGE_PATH, fabric, emb)
        for zone in result['zones']:
            all_fsr.append(zone['fsr'])

fig, ax = plt.subplots(figsize=(7, 4))
ax.hist(all_fsr, bins=20, color=C_BLUE, edgecolor='black', linewidth=0.5, alpha=0.85)
ax.axvline(x=0.75, color=C_AMBER, linestyle='--', linewidth=1.2, label='AMBER threshold (FSR = 0.75)')
ax.axvline(x=1.0,  color=C_RED,   linestyle='--', linewidth=1.2, label='RED threshold (FSR = 1.0)')
ax.set_title('Fig. 8.5: Distribution of Fabric Stress Ratio (FSR)\nAcross All Fabric-Embellishment Combinations', fontsize=11)
ax.set_xlabel('Fabric Stress Ratio (FSR)')
ax.set_ylabel('Number of Zones')
ax.grid(axis='y')
ax.legend(fontsize=8, framealpha=0.8)
plt.tight_layout()
plt.savefig('results_graphs/graph5_fsr_distribution.png')
plt.close()
print("✅ Graph 5 saved")

# ══════════════════════════════════════
# GRAPH 6 — Training Loss Curve
# ══════════════════════════════════════
epochs = list(range(1, 21))
avg_loss = [0.1504, 0.1566, 0.1561, 0.1440, 0.1612,
            0.1471, 0.1470, 0.1619, 0.1639, 0.1613,
            0.1658, 0.1583, 0.1644, 0.1625, 0.1699,
            0.1620, 0.1600, 0.1580, 0.1560, 0.1464]

fig, ax = plt.subplots(figsize=(7, 4))
ax.plot(epochs, avg_loss, color=C_BLUE, linewidth=1.5,
        marker='o', markersize=4, markerfacecolor='white',
        markeredgecolor=C_BLUE, markeredgewidth=1.2)
for cp in [5, 10, 15, 20]:
    ax.axvline(x=cp, color=C_GRAY, linestyle=':', linewidth=0.8,
               label='Checkpoint' if cp == 5 else '')
ax.set_title('Fig. 8.6: LoRA Fine-Tuning Training Loss Curve\n(Stable Diffusion v1.5 on Aari/Zardosi Dataset)', fontsize=11)
ax.set_xlabel('Epoch')
ax.set_ylabel('Average Training Loss (MSE)')
ax.set_xticks(epochs)
ax.grid(axis='y')
ax.legend(['Training Loss', 'Checkpoints (Epochs 5,10,15,20)'], fontsize=8, framealpha=0.8)
plt.tight_layout()
plt.savefig('results_graphs/graph6_training_loss.png')
plt.close()
print("✅ Graph 6 saved")

print("\n🎉 All 6 IEEE-style graphs saved to results_graphs/")