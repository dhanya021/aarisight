import subprocess
import os
import sys

# ── Search terms per category ──
CATEGORIES = {
    "aari_floral": [
        "aari embroidery floral motif",
        "aari work flower design",
        "aari embroidery rose pattern",
    ],
    "aari_geometric": [
        "aari geometric embroidery pattern",
        "aari border design embroidery",
        "aari work border pattern",
    ],
    "zardosi_bridal": [
        "zardosi bridal motif embroidery",
        "zardosi paisley pattern gold",
        "zardosi embroidery design bridal",
    ],
    "zardosi_heavy": [
        "heavy zardosi embroidery work",
        "zardosi lehenga motif closeup",
        "zardosi gold threadwork pattern",
    ],
}

BASE_DIR = os.path.join("data", "raw")
IMAGES_PER_TERM = 80  # ~80 per search term × 3 terms = ~240 per category

def collect():
    for folder, terms in CATEGORIES.items():
        save_path = os.path.join(BASE_DIR, folder)
        os.makedirs(save_path, exist_ok=True)
        print(f"\n{'='*50}")
        print(f"📁 Collecting: {folder}")
        print(f"{'='*50}")

        for term in terms:
            print(f"\n🔍 Searching: '{term}'")
            cmd = [
                sys.executable, "-m", "gallery_dl",
                "--dest", save_path,
                "--range", f"1-{IMAGES_PER_TERM}",
                f"https://www.google.com/search?q={term.replace(' ', '+')}&tbm=isch"
            ]
            try:
                subprocess.run(cmd, check=True)
            except subprocess.CalledProcessError as e:
                print(f"⚠️ Failed for '{term}': {e}")
                continue

        count = len([f for f in os.listdir(save_path) if f.endswith(('.jpg', '.png', '.jpeg'))])
        print(f"\n✅ {folder}: {count} images collected so far")

if __name__ == "__main__":
    print("🚀 AariSight Dataset Collection Starting...")
    collect()
    print("\n🎉 Collection complete! Check data/raw/ for your images.")