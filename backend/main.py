import io
import time
import numpy as np
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import tensorflow as tf

# ── Patch Dense before anything else touches Keras ──────────────────────────
_original_dense_init = tf.keras.layers.Dense.__init__

def _patched_dense_init(self, *args, **kwargs):
    kwargs.pop('quantization_config', None)
    _original_dense_init(self, *args, **kwargs)

tf.keras.layers.Dense.__init__ = _patched_dense_init
# ────────────────────────────────────────────────────────────────────────────

app = FastAPI(title="Image Detective API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model once at startup
try:
    model = tf.keras.models.load_model("model.keras", compile=False)
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    print("✅ Model loaded successfully.")
except Exception as e:
    print(f"❌ Failed to load model: {e}")
    model = None


def prepare_image(pil_image: Image.Image) -> np.ndarray:
    """Resize, preprocess and batch an image for MobileNetV2 inference."""
    pil_image = pil_image.resize((224, 224))
    img_array = tf.keras.preprocessing.image.img_to_array(pil_image)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = tf.keras.applications.mobilenet_v2.preprocess_input(img_array)
    return img_array


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/analyze")
async def analyze_image(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    # Validate file type
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=400, detail="Only JPEG, PNG and WEBP images are supported.")

    try:
        start_time = time.time()

        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        img_array = prepare_image(image)

        raw_score = float(model.predict(img_array, verbose=0)[0][0])
        elapsed_ms = (time.time() - start_time) * 1000

        
        is_deepfake = raw_score < 0.5
        confidence = (1 - raw_score) if is_deepfake else raw_score  # was the other way around

        print(f"DEBUG | file={file.filename} | raw={raw_score:.4f} | label={'Deepfake' if is_deepfake else 'Authentic'}")

        return {
            "classification": "Deepfake" if is_deepfake else "Authentic",
            "confidence": round(confidence * 100, 2),
            "inference_time": f"{elapsed_ms:.0f}ms",
            "raw_output": raw_score,
        }

    except Exception as e:
        print(f"Error during analysis: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Run with: uvicorn app:app --reload