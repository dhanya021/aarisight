FABRIC_PROFILES = {
    "silk": {
        "tensile_strength_n_per_cm": 35.0,
        "weight_gsm": 80,
        "elongation_at_break_pct": 20,
        "max_safe_bead_load_g_per_cm2": 0.45
    },
    "chiffon": {
        "tensile_strength_n_per_cm": 18.0,
        "weight_gsm": 40,
        "elongation_at_break_pct": 25,
        "max_safe_bead_load_g_per_cm2": 0.25
    },
    "organza": {
        "tensile_strength_n_per_cm": 22.0,
        "weight_gsm": 50,
        "elongation_at_break_pct": 15,
        "max_safe_bead_load_g_per_cm2": 0.30
    },
    "velvet": {
        "tensile_strength_n_per_cm": 55.0,
        "weight_gsm": 180,
        "elongation_at_break_pct": 18,
        "max_safe_bead_load_g_per_cm2": 0.80
    },
    "net": {
        "tensile_strength_n_per_cm": 12.0,
        "weight_gsm": 30,
        "elongation_at_break_pct": 30,
        "max_safe_bead_load_g_per_cm2": 0.15
    },
    "cotton": {
        "tensile_strength_n_per_cm": 40.0,
        "weight_gsm": 120,
        "elongation_at_break_pct": 10,
        "max_safe_bead_load_g_per_cm2": 0.55
    },
    "georgette": {
        "tensile_strength_n_per_cm": 20.0,
        "weight_gsm": 60,
        "elongation_at_break_pct": 22,
        "max_safe_bead_load_g_per_cm2": 0.28
    },
    "satin": {
        "tensile_strength_n_per_cm": 30.0,
        "weight_gsm": 100,
        "elongation_at_break_pct": 16,
        "max_safe_bead_load_g_per_cm2": 0.40
    },
}

EMBELLISHMENT_WEIGHTS = {
    "metallic_beads": 0.80,
    "glass_beads": 0.50,
    "sequins": 0.20,
    "zardosi_wire": 0.60,
    "pearls": 0.45,
    "dabka": 0.55,
    "sitara": 0.15,
}

def get_fabric(fabric_name: str) -> dict:
    fabric = FABRIC_PROFILES.get(fabric_name.lower())
    if not fabric:
        raise ValueError(f"Unknown fabric: {fabric_name}. Choose from {list(FABRIC_PROFILES.keys())}")
    return fabric

def get_embellishment_weight(embellishment: str) -> float:
    weight = EMBELLISHMENT_WEIGHTS.get(embellishment.lower())
    if not weight:
        raise ValueError(f"Unknown embellishment: {embellishment}")
    return weight