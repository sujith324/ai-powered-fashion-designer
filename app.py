# import os
# import cv2
# import torch
# import numpy as np
# import face_recognition
# from flask import Flask, render_template, request
# from diffusers import AutoPipelineForText2Image
# from PIL import Image
# import shutil # Import shutil for the fallback

# app = Flask(__name__)

# # --- Folder Setup ---
# app.config["UPLOAD_FOLDER"] = "static/uploads"
# app.config["OUTPUT_FOLDER"] = "static/outputs"
# os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
# os.makedirs(app.config["OUTPUT_FOLDER"], exist_ok=True)

# # --- 1. MODEL UPGRADE (From 60% to 95%) ---
# print("🎨 Loading Photorealistic Model...")
# device = "cuda" if torch.cuda.is_available() else "cpu"
# dtype = torch.float16 if device == "cuda" else torch.float32

# # We are replacing "sd-turbo" with a much better model
# varOcg = AutoPipelineForText2Image.from_pretrained(
#     "SG161222/Realistic_Vision_V5.1_noVAE", # <-- This is correct
#     torch_dtype=dtype,
#     variant="fp16" if device == "cuda" else None,
# )
# varOcg.to(device)
# print(f"✅ Model ready on: {device.upper()}")

# # --- Smart Face Swap (with Blending Improvement) ---
# def get_stable_landmarks(landmarks):
#     """Gets stable center points for eyes and nose."""
#     left_eye = np.mean(landmarks['left_eye'], axis=0)
#     right_eye = np.mean(landmarks['right_eye'], axis=0)
#     nose_tip = landmarks['nose_tip'][2] # Use the specific tip point
#     return left_eye, right_eye, nose_tip

# def smart_face_swap(user_path, ai_path, output_path):
#     """Aligns, color-corrects, and blends face using affine transform and landmarks."""
#     print("🔄 Starting smart face swap...")
#     user_img = cv2.imread(user_path)
#     ai_img = cv2.imread(ai_path)
#     if user_img is None: raise ValueError(f"❌ Failed to read user image: {user_path}")
#     if ai_img is None: raise ValueError(f"❌ Failed to read AI image: {ai_path}")

#     user_rgb = cv2.cvtColor(user_img, cv2.COLOR_BGR2RGB)
#     ai_rgb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2RGB)

#     # --- 1. Get Landmarks ---
#     # Try finding faces. Use 'cnn' for better accuracy if 'hog' fails, but it's slower.
#     user_locations = face_recognition.face_locations(user_rgb, model="hog")
#     ai_locations = face_recognition.face_locations(ai_rgb, model="hog")
    
#     if not user_locations: raise ValueError("❌ No face found in user image.")
#     if not ai_locations: raise ValueError("❌ No face found in AI image.")

#     user_landmarks_list = face_recognition.face_landmarks(user_rgb, face_locations=user_locations)
#     ai_landmarks_list = face_recognition.face_landmarks(ai_rgb, face_locations=ai_locations)
    
#     user_landmarks = user_landmarks_list[0]
#     ai_landmarks = ai_landmarks_list[0]

#     # Get stable anchor points for transform
#     user_left_eye, user_right_eye, user_nose = get_stable_landmarks(user_landmarks)
#     ai_left_eye, ai_right_eye, ai_nose = get_stable_landmarks(ai_landmarks)
    
#     user_pts = np.array([user_left_eye, user_right_eye, user_nose], dtype=np.float32)
#     ai_pts = np.array([ai_left_eye, ai_right_eye, ai_nose], dtype=np.float32)

#     # --- 2. Calculate Affine Transform ---
#     print("📐 Calculating alignment transform...")
#     M = cv2.getAffineTransform(user_pts, ai_pts)
#     h, w, _ = ai_img.shape

#     # --- 3. Create Mask on ORIGINAL User Image ---
#     user_face_points = np.concatenate([
#         user_landmarks['chin'],
#         user_landmarks['left_eyebrow'],
#         user_landmarks['right_eyebrow']
#     ])
#     user_hull = cv2.convexHull(user_face_points.astype(int))
#     user_mask = np.zeros(user_img.shape[:2], dtype=np.uint8)
#     cv2.fillConvexPoly(user_mask, user_hull, 255)

#     # --- 4. Warp BOTH Face and Mask ---
#     print("🧬 Warping face and mask...")
#     warped_face = cv2.warpAffine(user_img, M, (w, h))
#     warped_mask = cv2.warpAffine(user_mask, M, (w, h))

#     # --- 5. Color Correction ---
#     print("🎨 Correcting color tone...")
#     ai_face_mask_points = np.concatenate([
#         ai_landmarks['chin'],
#         ai_landmarks['left_eyebrow'],
#         ai_landmarks['right_eyebrow']
#     ])
#     ai_hull = cv2.convexHull(ai_face_mask_points.astype(int))
#     ai_face_mask = np.zeros(ai_img.shape[:2], dtype=np.uint8)
#     cv2.fillConvexPoly(ai_face_mask, ai_hull, 255)
    
#     ai_mean = cv2.mean(ai_img, mask=ai_face_mask)[:3]
#     warped_mean = cv2.mean(warped_face, mask=warped_mask)[:3]
    
#     color_diff = np.array(ai_mean) - np.array(warped_mean)
#     color_corrected_face = np.clip(warped_face.astype(float) + color_diff, 0, 255).astype(np.uint8)

#     # --- 6. Blend (with MASK FEATHERING) ---
#     print("🧩 Blending images...")
    
#     # --- 3. BLENDING IMPROVEMENT ---
#     # Feather the mask for a much smoother blend. This is key!
#     # (21, 21) is the blur strength, must be odd numbers.
#     warped_mask_blurred = cv2.GaussianBlur(warped_mask, (21, 21), 0)
    
#     # Find center of AI face
#     (x, y, w_mask, h_mask) = cv2.boundingRect(ai_face_mask)
#     center = (x + w_mask // 2, y + h_mask // 2)

#     # Use the BLURRED mask for cloning
#     warped_mask_3ch = cv2.merge([warped_mask_blurred, warped_mask_blurred, warped_mask_blurred])

#     # Use MIXED_CLONE for better texture blending
#     blended = cv2.seamlessClone(
#         color_corrected_face,  # src
#         ai_img,                # dst
#         warped_mask_3ch,       # mask
#         center,                # center
#         cv2.MIXED_CLONE        # method (MIXED_CLONE is often better)
#     )

#     cv2.imwrite(output_path, blended)
#     print(f"✅ Face swap complete! Saved to {output_path}")
#     return output_path
# # --- End of new function ---


# # --- Routes ---
# @app.route("/")
# def index():
#     return render_template("index.html")


# @app.route("/generate", methods=["POST"])
# def generate():
#     """Generates AI full-body outfit + swaps user face accurately."""
#     gender = request.form.get("gender")
#     style = request.form.get("style")
#     fabric = request.form.get("fabric")
#     color = request.form.get("color")
#     background = request.form.get("background") or "studio"
#     user_image = request.files.get("user_image")

#     if not user_image or not user_image.filename:
#         return "❌ Please upload your image.", 400

#     user_img_path = os.path.join(app.config["UPLOAD_FOLDER"], user_image.filename)
#     user_image.save(user_img_path)

#     # --- Build AI Prompt Automatically ---
#     prompt = (
#         f"photorealistic, 8k, masterpiece, sharp focus, " # Added quality words
#         f"Full-body {gender} model wearing a {color} {fabric} {style}, "
#         f"posing in a {background} background, DSLR photo, realistic lighting, "
#         f"fashion editorial style, professional look"
#     )
    
#     # --- 2. PROMPT UPGRADE (Negative Prompt) ---
#     negative_prompt = (
#         "cartoon, painting, illustration, (worst quality, low quality, normal quality:1.8), "
#         "ugly, deformed, blurry, bad anatomy, disfigured, poorly drawn face, "
#         "poorly drawn hands, watermark, text"
#     )

#     print(f"🧵 Generating outfit for: {prompt}")
#     ai_output_path = os.path.join(app.config["OUTPUT_FOLDER"], "ai_outfit.png")

#     # Generate AI Outfit
#     ai_image = varOcg(
#         prompt=prompt,
#         negative_prompt=negative_prompt,
#         num_inference_steps=30,  # Increased from 4
#         guidance_scale=7.5       # Standard CFG scale
#     ).images[0]
    
#     ai_image.save(ai_output_path)
#     print("✅ AI outfit generated successfully!")

#     # --- Face Swap ---
#     final_path = os.path.join(app.config["OUTPUT_FOLDER"], "final_tryon.png")
#     try:
#         smart_face_swap(user_img_path, ai_output_path, final_path)
#         print("✅ Face swap completed!")
#     except Exception as e:
#         print(f"⚠️ Face swap failed: {e}")
#         # Fallback: just show the AI image
#         shutil.copy(ai_output_path, final_path)
#         print(f"⚠️ Displaying fallback AI image. Error was: {e}")

#     # Render results
#     return render_template(
#         "result.html",
#         result_image=final_path.replace("\\", "/"),
#         user_image=user_img_path.replace("\\", "/")
#     )


# if __name__ == "__main__":
#     app.run(debug=True)

import os
import cv2
import torch
import numpy as np
import face_recognition
from flask import Flask, render_template, request
from diffusers import AutoPipelineForText2Image, EulerAncestralDiscreteScheduler
from PIL import Image
import shutil

app = Flask(__name__)

# --- Folder Setup ---
app.config["UPLOAD_FOLDER"] = "static/uploads"
app.config["OUTPUT_FOLDER"] = "static/outputs"
os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
os.makedirs(app.config["OUTPUT_FOLDER"], exist_ok=True)

# --- MODEL LOADING (CPU ONLY, OPTIMIZED) ---
print("🎨 Loading Realistic Vision model (CPU Mode)...")

device = "cpu"  # ✅ Force CPU-only mode
dtype = torch.float32

# Load the model
varOcg = AutoPipelineForText2Image.from_pretrained(
    "SG161222/Realistic_Vision_V5.1_noVAE",
    torch_dtype=dtype,
)
varOcg.scheduler = EulerAncestralDiscreteScheduler.from_config(varOcg.scheduler.config)
varOcg.to(device)
print(f"✅ Model ready on {device.upper()} mode!")

# --- Smart Face Swap Function ---
def get_stable_landmarks(landmarks):
    """Gets stable center points for eyes and nose."""
    left_eye = np.mean(landmarks['left_eye'], axis=0)
    right_eye = np.mean(landmarks['right_eye'], axis=0)
    nose_tip = landmarks['nose_tip'][2]  # Use the specific tip point
    return left_eye, right_eye, nose_tip


def smart_face_swap(user_path, ai_path, output_path):
    """Aligns, color-corrects, and blends face using affine transform and landmarks."""
    print("🔄 Starting smart face swap...")
    user_img = cv2.imread(user_path)
    ai_img = cv2.imread(ai_path)
    if user_img is None:
        raise ValueError(f"❌ Failed to read user image: {user_path}")
    if ai_img is None:
        raise ValueError(f"❌ Failed to read AI image: {ai_path}")

    user_rgb = cv2.cvtColor(user_img, cv2.COLOR_BGR2RGB)
    ai_rgb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2RGB)

    # --- 1. Detect Faces & Landmarks ---
    user_locations = face_recognition.face_locations(user_rgb, model="hog")
    ai_locations = face_recognition.face_locations(ai_rgb, model="hog")

    if not user_locations:
        raise ValueError("❌ No face found in user image.")
    if not ai_locations:
        raise ValueError("❌ No face found in AI image.")

    user_landmarks = face_recognition.face_landmarks(user_rgb, face_locations=user_locations)[0]
    ai_landmarks = face_recognition.face_landmarks(ai_rgb, face_locations=ai_locations)[0]

    # Get key anchor points
    user_left_eye, user_right_eye, user_nose = get_stable_landmarks(user_landmarks)
    ai_left_eye, ai_right_eye, ai_nose = get_stable_landmarks(ai_landmarks)

    user_pts = np.array([user_left_eye, user_right_eye, user_nose], dtype=np.float32)
    ai_pts = np.array([ai_left_eye, ai_right_eye, ai_nose], dtype=np.float32)

    # --- 2. Affine Transform ---
    print("📐 Aligning face...")
    M = cv2.getAffineTransform(user_pts, ai_pts)
    h, w, _ = ai_img.shape

    # --- 3. Mask Creation ---
    user_face_points = np.concatenate([
        user_landmarks['chin'],
        user_landmarks['left_eyebrow'],
        user_landmarks['right_eyebrow']
    ])
    user_mask = np.zeros(user_img.shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(user_mask, cv2.convexHull(user_face_points.astype(int)), 255)

    # --- 4. Warp ---
    print("🧬 Warping and color correcting...")
    warped_face = cv2.warpAffine(user_img, M, (w, h))
    warped_mask = cv2.warpAffine(user_mask, M, (w, h))

    ai_face_points = np.concatenate([
        ai_landmarks['chin'],
        ai_landmarks['left_eyebrow'],
        ai_landmarks['right_eyebrow']
    ])
    ai_mask = np.zeros(ai_img.shape[:2], dtype=np.uint8)
    cv2.fillConvexPoly(ai_mask, cv2.convexHull(ai_face_points.astype(int)), 255)

    # --- 5. Color Correction ---
    ai_mean = cv2.mean(ai_img, mask=ai_mask)[:3]
    warped_mean = cv2.mean(warped_face, mask=warped_mask)[:3]
    color_diff = np.array(ai_mean) - np.array(warped_mean)
    color_corrected = np.clip(warped_face.astype(float) + color_diff, 0, 255).astype(np.uint8)

    # --- 6. Blend with Feathered Mask ---
    print("🧩 Blending images...")
    warped_mask_blurred = cv2.GaussianBlur(warped_mask, (21, 21), 0)
    (x, y, w_mask, h_mask) = cv2.boundingRect(ai_mask)
    center = (x + w_mask // 2, y + h_mask // 2)
    warped_mask_3ch = cv2.merge([warped_mask_blurred]*3)

    blended = cv2.seamlessClone(
        color_corrected,
        ai_img,
        warped_mask_3ch,
        center,
        cv2.MIXED_CLONE
    )

    cv2.imwrite(output_path, blended)
    print(f"✅ Face swap done: {output_path}")
    return output_path


# --- Routes ---
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    """Generate AI outfit + smart face swap with unique filenames."""
    gender = request.form.get("gender")
    style = request.form.get("style")
    fabric = request.form.get("fabric")
    color = request.form.get("color")
    background = request.form.get("background") or "studio"
    user_image = request.files.get("user_image")

    if not user_image or not user_image.filename:
        return "❌ Please upload your image.", 400

    # Save uploaded user image
    user_img_path = os.path.join(app.config["UPLOAD_FOLDER"], user_image.filename)
    user_image.save(user_img_path)

    # --- Auto-incrementing filenames ---
    existing_outputs = os.listdir(app.config["OUTPUT_FOLDER"])
    count = len([f for f in existing_outputs if f.endswith(".png")]) + 1
    ai_filename = f"ai_outfit_{count:02d}.png"
    final_filename = f"final_tryon_{count:02d}.png"

    ai_output_path = os.path.join(app.config["OUTPUT_FOLDER"], ai_filename)
    final_path = os.path.join(app.config["OUTPUT_FOLDER"], final_filename)

    # --- Build AI Prompt Automatically ---
    prompt = (
        f"ultra realistic full-body {gender}, wearing a {color} {fabric} {style}, "
        f"posing in {background}, DSLR photo, 8k detail, fashion editorial lighting"
    )

    negative_prompt = (
        "cartoon, painting, drawing, lowres, blurry, distorted face, extra limbs, watermark, text"
    )

    print(f"🧵 Generating outfit (#{count}) on CPU: {prompt}")

    # Generate AI Outfit (CPU optimized)
    ai_image = varOcg(
        prompt=prompt,
        negative_prompt=negative_prompt,
        num_inference_steps=10,
        guidance_scale=6.0,
        height=640,
        width=480
    ).images[0]

    ai_image.save(ai_output_path)
    print(f"✅ AI outfit saved as {ai_filename}")

    # --- Smart Face Swap ---
    try:
        smart_face_swap(user_img_path, ai_output_path, final_path)
        print(f"✅ Face swap completed and saved as {final_filename}")
    except Exception as e:
        print(f"⚠️ Face swap failed: {e}")
        shutil.copy(ai_output_path, final_path)

    # Render results
    return render_template(
        "result.html",
        result_image=final_path.replace("\\", "/"),
        user_image=user_img_path.replace("\\", "/")
    )


if __name__ == "__main__":
    app.run(debug=True)
