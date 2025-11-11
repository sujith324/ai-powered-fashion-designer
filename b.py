import torch
from diffusers import StableDiffusionImg2ImgPipeline
from PIL import Image

# ---------------------------------------------------
# ✅ CPU-safe lightweight setup
# ---------------------------------------------------
device = "cpu"
dtype = torch.float32

print(" Loading Tiny Stable Diffusion (segmind/tiny-sd)...")
pipe = StableDiffusionImg2ImgPipeline.from_pretrained(
    "segmind/tiny-sd",
    torch_dtype=dtype
).to(device)

# ---------------------------------------------------
# ✅ Load your face image
# ---------------------------------------------------
init_image = Image.open("dhoni.jpg").convert("RGB").resize((512, 512))

# ---------------------------------------------------
#  Prompt
# ---------------------------------------------------
prompt = (
    "photorealistic portrait of a man wearing a blue denim kurta, "
    "posing in a garden, DSLR quality, professional lighting, realistic look"
)

negative_prompt = (
    "cartoon, painting, sketch, blurry, distorted, bad anatomy, fake face"
)

# ---------------------------------------------------
# ✅ Generate
# ---------------------------------------------------
print(" Generating image using TinySD... (CPU mode, 1–2 mins expected)")
result = pipe(
    prompt=prompt,
    image=init_image,
    strength=0.8,         # less = keep more of original face
    guidance_scale=7.5,   # balance realism and creativity
    negative_prompt=negative_prompt,
    num_inference_steps=20
).images[0]

# ---------------------------------------------------
# ✅ Save result
# ---------------------------------------------------
result.save("dono_tiny_stylish.png")
print(" Done! Saved as ajay_tiny_stylish.png")
