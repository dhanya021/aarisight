from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.physics_engine.feasibility_engine import analyze_design

app = FastAPI(
    title="AariSight API",
    description="Physics-Informed Feasibility Engine for Aari & Zardosi Embroidery Design",
    version="1.0.0"
)

# Allow React frontend to talk to this API later
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.get("/")
def root():
    return {"message": "AariSight API is running"}

@app.get("/fabrics")
def get_fabrics():
    """Returns all available fabric types."""
    from backend.physics_engine.fabric_profiles import FABRIC_PROFILES, EMBELLISHMENT_WEIGHTS
    return {
        "fabrics": list(FABRIC_PROFILES.keys()),
        "embellishments": list(EMBELLISHMENT_WEIGHTS.keys())
    }

@app.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    fabric: str = Form(...),
    embellishment: str = Form(...)
):
    """
    Upload a motif image + select fabric + embellishment type.
    Returns feasibility score and zone-level risk map.
    """
    # Save uploaded file temporarily
    temp_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = analyze_design(temp_path, fabric, embellishment)
        return {"status": "success", "result": result}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)