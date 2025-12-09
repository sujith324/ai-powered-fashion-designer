import os
import cv2
import torch
import numpy as np
import face_recognition
from flask import Flask, render_template, request
from diffusers import AutoPipelineForText2Image
from flask import jsonify
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash
from PIL import Image
import shutil
from flask_cors import CORS


import warnings
warnings.filterwarnings("ignore")
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

# --- Memory Optimization ---
os.environ["ORT_DISABLE_MEMORY_ARENA"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OMP_WAIT_POLICY"] = "PASSIVE"
os.environ["OMP_DYNAMIC"] = "FALSE"

# --- Flask Setup ---
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:5173"}})
app.secret_key = "ai_entcdsxbbdx12"
app.config["UPLOAD_FOLDER"] = "static/uploads"
app.config["OUTPUT_FOLDER"] = "static/outputs"
os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
os.makedirs(app.config["OUTPUT_FOLDER"], exist_ok=True)

# --- Load Stable Diffusion Turbo ---
print(" Loading Stable Diffusion Turbo model...")
device = "cuda" if torch.cuda.is_available() else "cpu"
dtype = torch.float16 if device == "cuda" else torch.float32

sd_pipe = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sd-turbo",
    torch_dtype=dtype,
    variant="fp16" if device == "cuda" else None,
)
sd_pipe.to(device)
sd_pipe.enable_attention_slicing()
print(f" Model ready on: {device.upper()}")

# ---------------------------
# Enhanced lightweight face swap (Option A)
# ---------------------------
def smart_face_swap(user_path, ai_path, output_path):
    print(" Running Option A: fast & good face align + blend")

    # Load images (BGR)
    user_img = cv2.imread(user_path)
    ai_img = cv2.imread(ai_path)

    if user_img is None or ai_img is None:
        print(" Could not read images")
        return None

    # Detect landmarks (face_recognition returns in rgb coords, but landmarks OK with cv2 images)
    user_landmarks = face_recognition.face_landmarks(user_img)
    ai_landmarks = face_recognition.face_landmarks(ai_img)

    if len(user_landmarks) == 0:
        print(" No face detected in user image")
        return None
    if len(ai_landmarks) == 0:
        print(" No face detected in AI image")
        return None

    U = user_landmarks[0]
    A = ai_landmarks[0]

    # choose 4 stable keypoints: left eye corner, right eye corner, nose tip, chin tip
    def get_keypoints(landmark):
        try:
            left_eye = landmark["left_eye"][0]
            right_eye = landmark["right_eye"][-1]
            nose = landmark["nose_tip"][len(landmark["nose_tip"])//2]
            chin = landmark["chin"][len(landmark["chin"])//2]
            return np.array([left_eye, right_eye, nose, chin], dtype=np.float32)
        except Exception as e:
            # fallback: use approximate points
            all_pts = []
            for k in ["left_eye","right_eye","nose_tip","chin"]:
                pts = landmark.get(k, [])
                if pts:
                    all_pts.append(pts[0])
            return np.array(all_pts, dtype=np.float32)

    src_pts = get_keypoints(U)
    dst_pts = get_keypoints(A)

    if src_pts.shape[0] < 3 or dst_pts.shape[0] < 3:
        print(" Not enough keypoints for alignment")
        return None

    # similarity transform (affine)
    M, inlier = cv2.estimateAffinePartial2D(src_pts, dst_pts)
    if M is None:
        print(" estimateAffinePartial2D failed")
        return None

    # Warp user image to AI coordinate space
    h_ai, w_ai = ai_img.shape[:2]
    warped_user = cv2.warpAffine(user_img, M, (w_ai, h_ai), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

    # Build convex hull mask from AI face landmarks (covers full face region)
    pts_list = []
    for k in ["chin","left_eyebrow","right_eyebrow","nose_bridge","nose_tip","top_lip","bottom_lip"]:
        pts = A.get(k, [])
        if pts:
            pts_list += pts
    if len(pts_list) == 0:
        print(" No face points found in AI image")
        return None

    pts = np.array(pts_list, dtype=np.int32)
    hull = cv2.convexHull(pts)
    mask = np.zeros((h_ai, w_ai), dtype=np.uint8)
    cv2.fillConvexPoly(mask, hull, 255)

    # Feather mask edges for smooth transition
    feather_ksize = max(31, int(min(w_ai, h_ai) * 0.06))  # scale kernel with image size
    if feather_ksize % 2 == 0:
        feather_ksize += 1
    mask = cv2.GaussianBlur(mask, (feather_ksize, feather_ksize), feather_ksize//3)

    # -----------------------
    # Color (skin tone) correction using YCrCb channel statistics (fixed broadcasting)
    # -----------------------
    try:
        warped_ycrcb = cv2.cvtColor(warped_user, cv2.COLOR_BGR2YCrCb).astype(np.float32)
        ai_ycrcb = cv2.cvtColor(ai_img, cv2.COLOR_BGR2YCrCb).astype(np.float32)

        mask_uint8 = (mask > 50).astype(np.uint8) * 255
        # compute mean/std in masked region
        w_mean, w_std = cv2.meanStdDev(warped_ycrcb, mask=mask_uint8)
        a_mean, a_std = cv2.meanStdDev(ai_ycrcb, mask=mask_uint8)

        # reshape to (1,1,3) for broadcasting
        w_mean = w_mean.reshape((1,1,3))
        w_std = w_std.reshape((1,1,3))
        a_mean = a_mean.reshape((1,1,3))
        a_std = a_std.reshape((1,1,3))
        w_std[w_std == 0] = 1.0

        corrected_ycrcb = ((warped_ycrcb - w_mean) * (a_std / w_std)) + a_mean
        corrected_ycrcb = np.clip(corrected_ycrcb, 0, 255).astype(np.uint8)
        corrected_bgr = cv2.cvtColor(corrected_ycrcb, cv2.COLOR_YCrCb2BGR)
    except Exception as e:
        print(" Color correction failed, fallback to warped_user:", e)
        corrected_bgr = warped_user.copy()

    # -----------------------
    # Composite corrected face onto AI image using seamlessClone for natural blending
    # -----------------------
    # center for clone = mean of hull points
    center = tuple(np.mean(pts, axis=0).astype(np.int32))

    # Prepare mask for seamlessClone: must be uint8 single channel (0/255)
    clone_mask = (mask > 50).astype(np.uint8) * 255

    try:
        # seamlessClone expects source sized same as target (we provide full-frame corrected_bgr)
        output = cv2.seamlessClone(corrected_bgr, ai_img, clone_mask, center, cv2.NORMAL_CLONE)
    except Exception as e:
        print(" seamlessClone failed, doing alpha blend fallback:", e)
        # simple alpha blending
        alpha = (mask.astype(np.float32) / 255.0)[:,:,None]
        output = (corrected_bgr.astype(np.float32) * alpha + ai_img.astype(np.float32) * (1-alpha)).astype(np.uint8)

    # save result
    cv2.imwrite(output_path, output)
    print(" Face blended (Option A) saved to", output_path)
    return output_path


# ---------------------------
# Routes
# ---------------------------


@app.route("/")
def index():
    return jsonify({
        "status": "success",
        "message": "API is running"
    })

# ---------- DATABASE SETUP ----------
def init_db():
    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            number TEXT NOT NULL,
            password TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()

init_db()

# ---------- REGISTER API ----------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    name = data.get("name")
    email = data.get("email")
    number = data.get("number")
    password = data.get("password")

    if not all([name, email, number, password]):
        return jsonify({"status": "error", "message": "All fields required"}), 400

    hashed_pw = generate_password_hash(password)

    try:
        conn = sqlite3.connect("users.db")
        c = conn.cursor()
        c.execute("INSERT INTO users (name, email, number, password) VALUES (?, ?, ?, ?)",
                  (name, email, number, hashed_pw))
        conn.commit()
        conn.close()

        return jsonify({"status": "success", "message": "User registered successfully"})
    except sqlite3.IntegrityError:
        return jsonify({"status": "error", "message": "Email already exists"}), 409


# ---------- LOGIN API ----------
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    conn = sqlite3.connect("users.db")
    c = conn.cursor()
    c.execute("SELECT id, name, email, number, password FROM users WHERE email=?", (email,))
    user = c.fetchone()
    conn.close()

    if not user:
        return jsonify({"status": "error", "message": "User not found"}), 404

    user_id, name, email, number, hashed_pw = user

    if check_password_hash(hashed_pw, password):
        return jsonify({
            "status": "success",
            "message": "Login successful",
            "user": {
                "id": user_id,
                "name": name,
                "email": email,
                "number": number
            }
        })
    else:
        return jsonify({"status": "error", "message": "Wrong password"}), 401


@app.route("/generate", methods=["POST"])
def generate():
    # --------- FORM INPUTS ---------
    gender = request.form.get("gender", "men")
    style = request.form.get("style", "t-shirt")
    fabric = request.form.get("fabric", "cotton")
    color = request.form.get("color", "blue")
    background = request.form.get("background") or "studio"
    user_image = request.files.get("user_image")

    if not user_image or not user_image.filename:
        return jsonify({"status": "error", "message": "Please upload your image"}), 400

    # --------- SAVE USER IMAGE ---------
    user_img_path = os.path.join(app.config["UPLOAD_FOLDER"], user_image.filename)
    user_image.save(user_img_path)

    # --------- FILE AUTO NUMBERING ---------
    def get_next_generated_filename(folder):
        files = [f for f in os.listdir(folder) if f.startswith("aigenerated") and f.endswith(".png")]

        if not files:
            return "aigenerated01.png"

        nums = []
        for f in files:
            num = f.replace("aigenerated", "").replace(".png", "")
            if num.isdigit():
                nums.append(int(num))

        next_num = max(nums) + 1
        return f"aigenerated{next_num:02d}.png"

    # Output file name auto increment
    gen_filename = get_next_generated_filename(app.config["OUTPUT_FOLDER"])
    ai_output_path = os.path.join(app.config["OUTPUT_FOLDER"], gen_filename)

    # Final output filename (face swapped image)
    final_filename = gen_filename.replace("aigenerated", "final_")
    final_path = os.path.join(app.config["OUTPUT_FOLDER"], final_filename)

    # --------- AI PROMPT ---------
    prompt = (
        f"Full-body {gender} model wearing a {color} {fabric} {style}, "
        f"posing in a {background} background, DSLR photo, realistic lighting, "
        f"face clearly visible, front facing, neutral expression, natural skin tone, "
        f"high resolution face, highly detailed face, close-up face clarity, "
        f"fashion editorial style, professional look"
    )

    print("Generating with prompt:", prompt)

    # --------- STABLE DIFFUSION GENERATION ---------
    ai_image = sd_pipe(
        prompt=prompt,
        num_inference_steps=8,
        guidance_scale=4.0
    ).images[0]

    ai_image.save(ai_output_path)
    print("Outfit generated:", gen_filename)

    # --------- FACE SWAP ---------
    try:
        result = smart_face_swap(user_img_path, ai_output_path, final_path)
        if result is None:
            raise RuntimeError("Face merge failed")
    except Exception as e:
        print("Face swap failed, fallback:", e)
        shutil.copy(ai_output_path, final_path)

    # --------- API RESPONSE ---------
    return jsonify({
        "status": "success",
        "message": "Try-on generated successfully",
        "user_image": user_img_path.replace("\\", "/"),
        "generated_image": ai_output_path.replace("\\", "/"),
        "final_result": final_path.replace("\\", "/")
    })


if __name__ == "__main__":
    app.run(port=8000, debug=True)
