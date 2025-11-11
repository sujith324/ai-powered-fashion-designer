from diffusers import StableDiffusionPipeline
import torch

pipe = StableDiffusionPipeline.from_pretrained(
    "segmind/tiny-sd",
    torch_dtype=torch.float32
).to("cpu")

prompt = "portrait of a stylish man wearing denim kurta, garden background, realistic lighting"
image = pipe(prompt, num_inference_steps=20, guidance_scale=7.5).images[0]
image.save("ajay_tinysd.png")
