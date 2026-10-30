import cv2
import numpy as np
from .fabric_profiles import get_fabric, get_embellishment_weight

GRID_SIZE = 4  # 4x4 = 16 zones

def calculate_sdi(image_gray: np.ndarray) -> float:
    """
    Stitch Density Index using adaptive thresholding.
    More accurate than fixed threshold — handles lighting variation
    and fabric texture in real embroidery images.
    """
    if image_gray.size == 0:
        return 0.0

    # Use Gaussian adaptive threshold for local texture analysis
    blurred = cv2.GaussianBlur(image_gray, (5, 5), 0)

    # Adaptive threshold — compares each pixel to local neighborhood mean
    adaptive = cv2.adaptiveThreshold(
        blurred, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        blockSize=11,
        C=2
    )

    # Also apply Otsu on the blurred image for hybrid approach
    _, otsu = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # Combine both — pixel must be dark in EITHER method
    combined = cv2.bitwise_or(adaptive, otsu)

    dark_pixels = np.sum(combined == 255)
    total_pixels = combined.size
    sdi = (dark_pixels / total_pixels) * 100

    # Clamp to 0-100
    return float(np.clip(sdi, 0.0, 100.0))

def calculate_zonal_sdi(image_gray: np.ndarray) -> np.ndarray:
    """Compute SDI for each zone in a 4x4 grid."""
    h, w = image_gray.shape
    zone_h = h // GRID_SIZE
    zone_w = w // GRID_SIZE
    zonal_sdi = np.zeros((GRID_SIZE, GRID_SIZE))

    for row in range(GRID_SIZE):
        for col in range(GRID_SIZE):
            zone = image_gray[
                row * zone_h:(row + 1) * zone_h,
                col * zone_w:(col + 1) * zone_w
            ]
            zonal_sdi[row][col] = calculate_sdi(zone)

    return zonal_sdi

def classify_zone(fsr: float) -> str:
    """Classify a zone based on Fabric Stress Ratio."""
    if fsr <= 0.75:
        return "GREEN"
    elif fsr <= 1.0:
        return "AMBER"
    else:
        return "RED"

def analyze_design(image_path: str, fabric_name: str, embellishment: str) -> dict:
    """
    Main function: takes an image + fabric + embellishment type,
    returns feasibility score and zone-level risk map.
    """
    # Load image
    image = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise FileNotFoundError(f"Image not found at: {image_path}")

    # Resize to standard analysis resolution
    image = cv2.resize(image, (512, 512))

    # Get fabric and embellishment data
    fabric = get_fabric(fabric_name)
    emb_weight = get_embellishment_weight(embellishment)
    max_safe_load = fabric["max_safe_bead_load_g_per_cm2"]

    # Calculate zonal SDI
    zonal_sdi = calculate_zonal_sdi(image)

    # Calculate ZWE and FSR per zone
    results = []
    for row in range(GRID_SIZE):
        for col in range(GRID_SIZE):
            sdi = zonal_sdi[row][col]
            zwe = (sdi / 100) * emb_weight   # Zonal Weight Estimate
            fsr = zwe / max_safe_load          # Fabric Stress Ratio
            label = classify_zone(fsr)

            results.append({
                "zone": f"R{row+1}C{col+1}",
                "sdi": round(sdi, 2),
                "zwe": round(zwe, 4),
                "fsr": round(fsr, 4),
                "label": label
            })

    # Aggregate feasibility score
    green_count = sum(1 for z in results if z["label"] == "GREEN")
    feasibility_score = round((green_count / len(results)) * 100, 1)

    return {
        "fabric": fabric_name,
        "embellishment": embellishment,
        "feasibility_score": feasibility_score,
        "overall": classify_zone(1 - feasibility_score / 100),
        "zones": results
    }
