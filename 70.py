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

# --- Smart Face Swap (NEW CORRECTED VERSION) ---
def get_stable_landmarks(landmarks):
    """Gets stable center points for eyes and nose."""
    left_eye = np.mean(landmarks['left_eye'], axis=0)
    right_eye = np.mean(landmarks['right_eye'], axis=0)
    nose_tip = landmarks['nose_tip'][2] # Use the specific tip point
    return left_eye, right_eye, nose_tip

def smart_face_swap(user_path, ai_path, output_path):
    """Aligns, color-corrects, and blends face using affine transform and landmarks."""
    print("🔄 Starting smart face swap...")
    user_img = cv2.imread(user_path)
    ai_img = cv2.imread(ai_path)
    if user_img is None: raise ValueError(f"❌ Failed to read user image: {user_path}")
    if ai_img is None: raise ValueError(f"❌ Failed to read AI image: {ai_img}")

    user_rgb = cv2.cvtColor(user_img, cv2.COLOR_BGR2RGB)
    ai_rgb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2RGB)

    # --- 1. Get Landmarks ---
    user_landmarks_list = face_recognition.face_landmarks(user_rgb)
    ai_landmarks_list = face_recognition.face_landmarks(ai_rgb)

    if not user_landmarks_list: raise ValueError("❌ No face found in user image.")
    if not ai_landmarks_list: raise ValueError("❌ No face found in AI image.")
    
    user_landmarks = user_landmarks_list[0]
    ai_landmarks = ai_landmarks_list[0]

    # Get stable anchor points for transform
    user_left_eye, user_right_eye, user_nose = get_stable_landmarks(user_landmarks)
    ai_left_eye, ai_right_eye, ai_nose = get_stable_landmarks(ai_landmarks)
    
    user_pts = np.array([user_left_eye, user_right_eye, user_nose], dtype=np.float32)
    ai_pts = np.array([ai_left_eye, ai_right_eye, ai_nose], dtype=np.float32)

    # --- 2. Calculate Affine Transform ---
    print("📐 Calculating alignment transform...")
    M = cv2.getAffineTransform(user_pts, ai_pts)
    h, w, _ = ai_img.shape

    # --- 3. Create Mask on ORIGINAL User Image ---
    # We use a full face convex hull for a complete mask
    user_face_points = np.concatenate([
        user_landmarks['chin'],
        user_landmarks['left_eyebrow'],
        user_landmarks['right_eyebrow']
    ])
    user_hull = cv2.convexHull(user_face_points.astype(int))
    
    # Create a mask from the user's face hull
    user_mask = np.zeros(user_img.shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(user_mask, user_hull, 255)

    # --- 4. Warp BOTH Face and Mask ---
    print("🧬 Warping face and mask...")
    # Warp the user's face to align with the AI image
    warped_face = cv2.warpAffine(user_img, M, (w, h))
    # Warp the user's mask to align with the AI image
    warped_mask = cv2.warpAffine(user_mask, M, (w, h))

    # --- 5. Color Correction (Simple but effective) ---
    print("🎨 Correcting color tone...")
    # Get average color of AI face area
    ai_face_mask_points = np.concatenate([
        ai_landmarks['chin'],
        ai_landmarks['left_eyebrow'],
        ai_landmarks['right_eyebrow']
    ])
    ai_hull = cv2.convexHull(ai_face_mask_points.astype(int))
    ai_face_mask = np.zeros(ai_img.shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(ai_face_mask, ai_hull, 255)
    
    # Use the AI face mask to get target color
    ai_mean = cv2.mean(ai_img, mask=ai_face_mask)[:3]
    # Use the warped mask to get source color
    warped_mean = cv2.mean(warped_face, mask=warped_mask)[:3]
    
    # Simple color correction by adding the difference
    color_diff = np.array(ai_mean) - np.array(warped_mean)
    color_corrected_face = np.clip(warped_face.astype(float) + color_diff, 0, 255).astype(np.uint8)

    # --- 6. Blend using seamlessClone ---
    print("🧩 Blending images...")
    # Find the center of the AI face for seamlessClone
    (x, y, w_mask, h_mask) = cv2.boundingRect(ai_face_mask)
    center = (x + w_mask // 2, y + h_mask // 2)

    # Use the warped_mask (now 3 channels) for blending
    warped_mask_3ch = cv2.merge([warped_mask, warped_mask, warped_mask])

    blended = cv2.seamlessClone(
        color_corrected_face,  # src: The aligned and color-corrected face
        ai_img,                # dst: The target AI image
        warped_mask_3ch,       # mask: The aligned mask
        center,                # center: The center of the target face
        cv2.NORMAL_CLONE       # method
    )

    cv2.imwrite(output_path, blended)
    print(f"✅ Face swap complete! Saved to {output_path}")
    return output_path
# --- End of new function ---


# --- Routes ---
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    """Generates AI full-body outfit + swaps user face accurately."""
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

    # --- Build AI Prompt Automatically ---
    prompt = (
        f"Full-body {gender} model wearing a {color} {fabric} {style}, "
        f"posing in a {background} background, DSLR photo, realistic lighting, "
        f"fashion editorial style, professional look"
    )

    print(f"🧵 Generating outfit for: {prompt}")
    ai_output_path = os.path.join(app.config["OUTPUT_FOLDER"], "ai_outfit.png")

    # Generate AI Outfit
    ai_image = varOcg(prompt=prompt, num_inference_steps=4, guidance_scale=2.0).images[0]
    ai_image.save(ai_output_path)
    print("✅ AI outfit generated successfully!")

    # --- Face Swap ---
    final_path = os.path.join(app.config["OUTPUT_FOLDER"], "final_tryon.png")
    try:
        smart_face_swap(user_img_path, ai_output_path, final_path)
        print("✅ Face swap completed!")
    except Exception as e:
        print(f"⚠️ Face swap failed: {e}")
        # If swap fails, just show the AI image
        # We need to copy it to the final_path name
        import shutil
        shutil.copy(ai_output_path, final_path)
        print(f"⚠️ Displaying fallback AI image. Error was: {e}")

    # Render results
    return render_template(
        "result.html",
        result_image=final_path.replace("\\", "/"),
        user_image=user_img_path.replace("\\", "/")
    )


if __name__ == "__main__":
    app.run(port=8000, debug=True)