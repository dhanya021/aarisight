from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import shutil, os, sys, torch, base64, io

sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..'))
from backend.physics_engine.feasibility_engine import analyze_design

app = FastAPI(
    title="AariSight API",
    description="Physics-Informed Feasibility Engine for Aari & Zardosi Embroidery Design",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

NEG = "person, model, mannequin, hands, face, full garment, saree, blouse, dress, clothing, background, blurry, text, watermark, logo, low quality"

LORA_PATH = os.path.join(
    os.path.dirname(__file__), '..', 'models', 'aarisight_lora_FINAL.pt'
)

# ── Load model at startup ──
pipe = None

def load_model():
    global pipe
    try:
        from diffusers import StableDiffusionPipeline
        from peft import LoraConfig, get_peft_model

        print("🔄 Loading Stable Diffusion + LoRA model...")
        device = "cuda" if torch.cuda.is_available() else "cpu"
        dtype  = torch.float16 if device == "cuda" else torch.float32
        print(f"   Device: {device.upper()}")

        pipe = StableDiffusionPipeline.from_pretrained(
            "runwayml/stable-diffusion-v1-5",
            torch_dtype=dtype,
            safety_checker=None,
            requires_safety_checker=False
        ).to(device)

        lora_config = LoraConfig(
            r=16, lora_alpha=16,
            target_modules=["to_q", "to_v", "to_k", "to_out.0"],
            lora_dropout=0.05, bias="none"
        )
        pipe.unet = get_peft_model(pipe.unet, lora_config)

        if os.path.exists(LORA_PATH):
            pipe.unet.load_state_dict(
                torch.load(LORA_PATH, map_location=device)
            )
            print("✅ LoRA weights loaded!")
        else:
            print(f"⚠️ LoRA weights not found at {LORA_PATH} — using base model")

        pipe.unet.eval()
        print(f"✅ Model ready on {device.upper()}!")

    except Exception as e:
        print(f"❌ Model loading failed: {e}")
        pipe = None

load_model()

# ── Endpoints ──

@app.get("/")
def root():
    return {
        "message": "AariSight API is running",
        "model_loaded": pipe is not None
    }

@app.get("/fabrics")
def get_fabrics():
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
    temp_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    try:
        result = analyze_design(temp_path, fabric, embellishment)
        return {"status": "success", "result": result}
    except Exception as e:
        return {"status": "error", "message": str(e)}
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@app.post("/generate")
async def generate(request: dict):
    if pipe is None:
        return {"status": "error", "message": "Model not loaded. Check server logs."}

    prompt = request.get("prompt", "").strip()
    fabric = request.get("fabric", "silk")

    if not prompt:
        return {"status": "error", "message": "Prompt is required."}

    try:
        device = "cuda" if torch.cuda.is_available() else "cpu"
        
        enhanced = f"sks_aari {prompt}, close-up, flat lay, Indian traditional handwork embroidery motif, detailed stitching"
        
        print(f"⚡ Generating: {prompt[:60]}...")

        seed = request.get("seed")
        gen = torch.Generator(device).manual_seed(int(seed)) if seed is not None else None

        with torch.inference_mode():
            image = pipe(
                enhanced,
                negative_prompt=NEG,
                num_inference_steps=30,
                guidance_scale=8,
                width=512, height=512,
                generator=gen
            ).images[0]

        buffer = io.BytesIO()
        image.save(buffer, format="PNG")
        img_b64 = base64.b64encode(buffer.getvalue()).decode()

        return {
            "status": "success",
            "image": img_b64,
            "prompt": prompt,
            "fabric": fabric
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}