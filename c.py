import os
import cv2
import torch
import numpy as np
import face_recognition
from flask import Flask, render_template, request
from diffusers import AutoPipelineForText2Image
from PIL import Image

app = Flask(__name__)

# --- Folder Setup ---
app.config["UPLOAD_FOLDER"] = "static/uploads"
app.config["OUTPUT_FOLDER"] = "static/outputs"
os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
os.makedirs(app.config["OUTPUT_FOLDER"], exist_ok=True)

# --- Load Model ---
print("🎨 Loading Stable Diffusion Turbo model...")
device = "cuda" if torch.cuda.is_available() else "cpu"
dtype = torch.float16 if device == "cuda" else torch.float32

varOcg = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sd-turbo",
    torch_dtype=dtype,
    variant="fp16" if device == "cuda" else None,
)
varOcg.to(device)
print(f"✅ Model ready on: {device.upper()}")


# --- Helper ---
def get_stable_landmarks(landmarks):
    """Get stable reference points for alignment."""
    left_eye = np.mean(landmarks["left_eye"], axis=0)
    right_eye = np.mean(landmarks["right_eye"], axis=0)
    nose_tip = np.mean(landmarks["nose_tip"], axis=0)
    return np.array([left_eye, right_eye, nose_tip], dtype=np.float32)


def smart_face_swap(user_path, ai_path, output_path):
    """Enhanced face swap with geometric + tone correction."""
    print("🔄 Starting enhanced face swap...")

    user_img = cv2.imread(user_path)
    ai_img = cv2.imread(ai_path)

    if user_img is None or ai_img is None:
        raise ValueError("❌ Failed to load input images.")

    user_rgb = cv2.cvtColor(user_img, cv2.COLOR_BGR2RGB)
    ai_rgb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2RGB)

    user_landmarks_list = face_recognition.face_landmarks(user_rgb)
    ai_landmarks_list = face_recognition.face_landmarks(ai_rgb)

    if not user_landmarks_list or not ai_landmarks_list:
        raise ValueError("❌ Face landmarks not detected.")

    user_landmarks = user_landmarks_list[0]
    ai_landmarks = ai_landmarks_list[0]

    user_pts = get_stable_landmarks(user_landmarks)
    ai_pts = get_stable_landmarks(ai_landmarks)

    # --- Step 1: Affine Alignment ---
    print("📐 Calculating transform...")
    M, _ = cv2.estimateAffinePartial2D(user_pts, ai_pts)
    h, w, _ = ai_img.shape
    warped_face = cv2.warpAffine(user_img, M, (w, h), flags=cv2.INTER_CUBIC)

    # --- Step 2: Face Mask (Convex Hull for full region) ---
    user_points = np.concatenate([
        user_landmarks["chin"],
        user_landmarks["left_eyebrow"],
        user_landmarks["right_eyebrow"],
        user_landmarks["nose_bridge"]
    ])
    hull = cv2.convexHull(user_points.astype(int))
    mask = np.zeros(user_img.shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(mask, hull, 255)

    warped_mask = cv2.warpAffine(mask, M, (w, h))
    warped_mask = cv2.GaussianBlur(warped_mask, (25, 25), 10)

    # --- Step 3: Color Balance (Avoid shape mismatch) ---
    print("🎨 Color tone matching...")
    src_ycrcb = cv2.cvtColor(warped_face, cv2.COLOR_BGR2YCrCb)
    dst_ycrcb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2YCrCb)

    src_mean, src_std = cv2.meanStdDev(src_ycrcb)
    dst_mean, dst_std = cv2.meanStdDev(dst_ycrcb)

    src_std[src_std == 0] = 1
    adjusted = ((src_ycrcb - src_mean) * (dst_std / src_std)) + dst_mean
    adjusted = np.clip(adjusted, 0, 255).astype(np.uint8)
    corrected_face = cv2.cvtColor(adjusted, cv2.COLOR_YCrCb2BGR)

    # --- Step 4: Scale face slightly for perfect fit ---
    print("⚙️ Scaling face to fit...")
    scale_factor = 1.05  # fine-tune for better fit
    center = (int(w / 2), int(h / 2))
    scaled_face = cv2.resize(corrected_face, None, fx=scale_factor, fy=scale_factor, interpolation=cv2.INTER_CUBIC)
    scaled_mask = cv2.resize(warped_mask, None, fx=scale_factor, fy=scale_factor, interpolation=cv2.INTER_CUBIC)

    y_off = int(center[1] - scaled_face.shape[0] / 2)
    x_off = int(center[0] - scaled_face.shape[1] / 2)
    y1, y2 = y_off, y_off + scaled_face.shape[0]
    x1, x2 = x_off, x_off + scaled_face.shape[1]

    # Clip if outside bounds
    y1, y2 = max(0, y1), min(h, y2)
    x1, x2 = max(0, x1), min(w, x2)

    # --- Step 5: Blend face naturally ---
    print("🧩 Blending...")
    mask_3ch = cv2.merge([scaled_mask, scaled_mask, scaled_mask])
    mask_3ch = (mask_3ch / 255.0)[y1:y2, x1:x2]
    region = ai_img[y1:y2, x1:x2]
    face_crop = scaled_face[y1:y2, x1:x2]

    blended = (face_crop * mask_3ch + region * (1 - mask_3ch)).astype(np.uint8)

    final = ai_img.copy()
    final[y1:y2, x1:x2] = blended

    cv2.imwrite(output_path, final)
    print(f"✅ Saved enhanced face swap to {output_path}")
    return output_path


# --- Flask Routes ---
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    gender = request.form.get("gender")
    style = request.form.get("style")
    fabric = request.form.get("fabric")
    color = request.form.get("color")
    background = request.form.get("background") or "studio"
    user_image = request.files.get("user_image")

    if not user_image or not user_image.filename:
        return "❌ Please upload your image.", 400

    user_img_path = os.path.join(app.config["UPLOAD_FOLDER"], user_image.filename)
    user_image.save(user_img_path)

    prompt = (
        f"Full-body {gender} model wearing a {color} {fabric} {style}, "
        f"posing in a {background} background, DSLR photo, realistic lighting, "
        f"fashion editorial style, professional look"
    )

    ai_output_path = os.path.join(app.config["OUTPUT_FOLDER"], "ai_outfit.png")
    print(f"🧵 Generating with prompt: {prompt}")

    ai_image = varOcg(prompt=prompt, num_inference_steps=4, guidance_scale=2.0).images[0]
    ai_image.save(ai_output_path)
    print("✅ Outfit generated successfully!")

    final_path = os.path.join(app.config["OUTPUT_FOLDER"], "final_tryon.png")

    try:
        smart_face_swap(user_img_path, ai_output_path, final_path)
    except Exception as e:
        print(f"⚠️ Face swap failed: {e}")
        import shutil
        shutil.copy(ai_output_path, final_path)

    return render_template(
        "result.html",
        result_image=final_path.replace("\\", "/"),
        user_image=user_img_path.replace("\\", "/"),
    )


if __name__ == "__main__":
    app.run(port=8000, debug=True)
