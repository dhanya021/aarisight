# AariSight

A design tool for Aari and Zardosi embroidery. It generates motifs with a fine-tuned Stable Diffusion model, then checks whether a motif can realistically be stitched on a chosen fabric with a chosen embellishment.

Live demo: https://huggingface.co/spaces/dhanya444/aarisight

<!-- Add a screenshot of the React interface at docs/screenshot.png, then uncomment the next line -->
<!-- ![AariSight interface](docs/screenshot.png) -->

General image generators will draw a heavy bridal motif without knowing it might sag or tear a chiffon blouse. AariSight adds a quick feasibility check before the physical sampling step: pick a fabric and an embellishment, and get a score plus a 4×4 map of the regions likely to be too heavy.

## Built with

- **Generation:** Stable Diffusion v1.5 with a LoRA adapter (rank 16), using PyTorch, Diffusers, PEFT and Transformers. Trained on 124 Aari and Zardosi images (augmented to 800), BLIP captions, 20 epochs, on a Colab T4.
- **Feasibility engine:** Python, OpenCV and NumPy. Covers 8 fabrics and 7 embellishments.
- **App:** FastAPI backend, React (Vite) frontend with Axios.
- **Demo:** Gradio on Hugging Face Spaces (free shared GPU, so generation has a daily limit; the analyzer always works).

## How the feasibility score works

The image is resized to 512×512, converted to grayscale and split into a 4×4 grid. Each zone is blurred and thresholded (adaptive Gaussian and Otsu), then:

- **SDI**, the stitch density index, is the percentage of thread or bead pixels in the zone.
- **ZWE**, the zonal weight estimate, is SDI/100 × the embellishment's unit weight.
- **FSR**, the fabric stress ratio, is ZWE divided by the fabric's maximum safe load.

A zone is green at FSR ≤ 0.75, amber up to 1.0 and red above that. The score is the share of green zones out of 16.

## Results so far

Preliminary: one seed, 48 generated images per model, compared against the 124 training images.

| | FID | KID | CLIP score |
|---|---|---|---|
| Base Stable Diffusion v1.5 | 228.7 | 0.0557 | about 28.4 |
| With the LoRA | 192.8 | 0.0299 | about 28.4 |

For the same bridal motif with metallic beads, the feasibility score was 81.2% on velvet, 18.8% on silk and 0% on net.

## Limitations

- FID and KID against only 124 reference images are noisy, so treat them as a rough signal.
- The check is an image-based proxy for stitch density and weight, not a model of real stitch geometry or tension.
- The fabric and embellishment values are approximations and have not been calibrated against physical tests or artisan feedback.

## Repository layout

```
backend/api/main.py            FastAPI app: /generate, /analyze, /fabrics
backend/physics_engine/        feasibility engine and fabric/embellishment profiles
frontend/                      React + Vite interface
evaluate_aarisight.py          evaluation script
results_graphs.py              plots for the results
```