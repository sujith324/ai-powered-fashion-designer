# __define-ocg__
# AI Fashion Designer (Terminal Version) - Auto CPU/GPU Safe + Auto numbering
from diffusers import AutoPipelineForText2Image
import torch
import os

print(" Loading AI model...")

# Check device type
device = "cuda" if torch.cuda.is_available() else "cpu"
dtype = torch.float16 if device == "cuda" else torch.float32

# Load model safely
varOcg = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sd-turbo",
    torch_dtype=dtype,
    variant="fp16" if device == "cuda" else None,
)
varOcg.to(device)
print(f" Model ready! (Running on: {device.upper()})\n")

# Take user inputs
gender = input("Enter Gender (men / women / kids): ").strip()
style = input("Enter Style (kurti / saree / lehenga / suit / western): ").strip()
fabric = input("Enter Fabric Type: ").strip()
color = input("Enter Color: ").strip()

# Build AI prompt
varFiltersCg = (
    f"A realistic {color} {fabric} {style} outfit design for {gender}, "
    f"studio lighting, front view, detailed fabric texture, fashion photo"
)

# === Create output folder and auto file numbering ===
output_dir = "generated_designs"
os.makedirs(output_dir, exist_ok=True)

# Find next available file number
existing = [f for f in os.listdir(output_dir) if f.startswith("generated_fashion_design")]
next_num = len(existing) + 1
output_file = os.path.join(output_dir, f"generated_fashion_design{next_num:02}.png")

# === Generate and save image ===
print("\n Generating outfit design... Please wait (CPU may take several minutes)...")
image = varOcg(varFiltersCg, num_inference_steps=2, guidance_scale=0.0).images[0]
image.save(output_file)

print(f"\n Fashion design generated successfully!")
print(f" Saved as: {output_file}")
