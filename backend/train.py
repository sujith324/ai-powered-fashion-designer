
"""
train_dcgan_full.py

Full DCGAN training script for fashion images.

"""

import os
import time
import argparse
from pathlib import Path
from typing import List

import random
import math
from PIL import Image

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms, utils as vutils

# ---------------------------
# Utilities / Setup
# ---------------------------

def seed_everything(seed: int = 42):
    random.seed(seed)
    os.environ["PYTHONHASHSEED"] = str(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.benchmark = True
    torch.backends.cudnn.deterministic = False

def make_dirs(p: str):
    os.makedirs(p, exist_ok=True)

# ---------------------------
# Dataset: load ANY images (walk subfolders)
# ---------------------------
class SimpleImageDataset(Dataset):
    def __init__(self, root_paths: List[str], transform=None):
        self.paths = root_paths
        self.transform = transform

    def __len__(self):
        return len(self.paths)

    def __getitem__(self, idx):
        p = self.paths[idx]
        img = Image.open(p).convert("RGB")
        if self.transform:
            img = self.transform(img)
        return img, 0

def collect_image_paths(data_root: str, exts=None):
    if exts is None:
        exts = [".jpg", ".jpeg", ".png", ".bmp", ".webp"]
    image_paths = []
    for root, _, files in os.walk(data_root):
        for f in files:
            if any(f.lower().endswith(e) for e in exts):
                image_paths.append(os.path.join(root, f))
    return sorted(image_paths)

def get_dataloader_any(data_root: str, image_size: int, batch_size: int, num_workers: int):
    print(f"[DATA] Scanning: {data_root}")
    image_paths = collect_image_paths(data_root)
    if len(image_paths) == 0:
        raise RuntimeError(f"No images found at {data_root}. Make sure files exist and extensions are correct.")
    print(f"[DATA] Found {len(image_paths)} images.")

    transform = transforms.Compose([
        transforms.Resize((image_size, image_size)),
        transforms.RandomHorizontalFlip(),
        transforms.ToTensor(),
        transforms.Normalize([0.5]*3, [0.5]*3)
    ])

    dataset = SimpleImageDataset(image_paths, transform)
    loader = DataLoader(dataset, batch_size=batch_size, shuffle=True,
                        num_workers=num_workers, pin_memory=True, drop_last=True)
    return loader, len(image_paths)

# ---------------------------
# DCGAN Generator & Discriminator (improved)
# ---------------------------
class DCGANGenerator(nn.Module):
    def __init__(self, nz=100, ngf=128, nc=3, image_size=128):
        super().__init__()
        assert image_size % 16 == 0, "image_size must be multiple of 16"
        # Build progressive ConvTranspose stack
        mult = 8  # starting multiplier
        layers = []
        # First layer: nz -> ngf * mult, output 4x4
        layers += [
            nn.ConvTranspose2d(nz, ngf * mult, 4, 1, 0, bias=False),
            nn.BatchNorm2d(ngf * mult),
            nn.ReLU(True)
        ]

        curr_mult = mult
        # Upsample until close to image_size/2
        size = 4
        while size < image_size // 2:
            next_mult = max(curr_mult // 2, 1)
            layers += [
                nn.ConvTranspose2d(ngf * curr_mult, ngf * next_mult, 4, 2, 1, bias=False),
                nn.BatchNorm2d(ngf * next_mult),
                nn.ReLU(True)
            ]
            curr_mult = next_mult
            size *= 2

        # Final conv to produce RGB image
        layers += [
            nn.ConvTranspose2d(ngf * curr_mult, nc, 4, 2, 1, bias=False),
            nn.Tanh()
        ]

        self.main = nn.Sequential(*layers)

    def forward(self, z):
        # z shape: (batch, nz)
        return self.main(z.view(z.size(0), z.size(1), 1, 1))


class DCGANDiscriminator(nn.Module):
    def __init__(self, nc=3, ndf=64, image_size=128):
        super().__init__()
        assert image_size % 16 == 0, "image_size must be multiple of 16"
        layers = []
        # First layer
        layers += [
            nn.Conv2d(nc, ndf, 4, 2, 1, bias=False),
            nn.LeakyReLU(0.2, inplace=True)
        ]

        curr_ndf = ndf
        size = image_size // 2
        # Keep downsampling until 4x4
        while size > 4:
            next_ndf = min(curr_ndf * 2, 1024)
            layers += [
                nn.Conv2d(curr_ndf, next_ndf, 4, 2, 1, bias=False),
                nn.BatchNorm2d(next_ndf),
                nn.LeakyReLU(0.2, inplace=True)
            ]
            curr_ndf = next_ndf
            size //= 2

        # Final conv to single logit
        layers += [
            nn.Conv2d(curr_ndf, 1, 4, 1, 0, bias=False)
        ]

        self.main = nn.Sequential(*layers)

    def forward(self, x):
        out = self.main(x)
        return out.view(-1)

# ---------------------------
# Helpers: weights init, save, sample
# ---------------------------
def weights_init(m):
    classname = m.__class__.__name__
    if classname.find('Conv') != -1:
        try:
            nn.init.normal_(m.weight.data, 0.0, 0.02)
        except Exception:
            pass
    elif classname.find('BatchNorm') != -1:
        try:
            nn.init.normal_(m.weight.data, 1.0, 0.02)
            nn.init.constant_(m.bias.data, 0)
        except Exception:
            pass

def save_checkpoint(state: dict, path: str):
    torch.save(state, path)

def sample_and_save(generator: nn.Module, fixed_noise: torch.Tensor, out_dir: str, step: int, device: torch.device, nrow=8):
    generator.eval()
    with torch.no_grad():
        fake = generator(fixed_noise.to(device))
        img = (fake + 1.0) / 2.0  
        fname = os.path.join(out_dir, f"sample_{step:06d}.png")
        vutils.save_image(img, fname, nrow=nrow, padding=2)
    generator.train()

# ---------------------------
# Training loop
# ---------------------------
def train_dcgan(args):
    seed_everything(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() and (not args.force_cpu) else "cpu")
    print(f"[INFO] Device: {device}")

    out_root = Path(args.out_dir)
    samples_dir = out_root / "samples"
    ckpt_dir = out_root / "checkpoints"
    logs_dir = out_root / "logs"
    make_dirs(samples_dir)
    make_dirs(ckpt_dir)
    make_dirs(logs_dir)

    dataloader, dataset_size = get_dataloader_any(args.data_root, args.image_size, args.batch_size, args.num_workers)
    print(f"[DATA] Dataset size: {dataset_size} images")

    # Models
    netG = DCGANGenerator(nz=args.nz, ngf=args.ngf, nc=3, image_size=args.image_size).to(device)
    netD = DCGANDiscriminator(nc=3, ndf=args.ndf, image_size=args.image_size).to(device)
    netG.apply(weights_init)
    netD.apply(weights_init)

    # Loss & optim
    criterion = nn.BCEWithLogitsLoss()
    optimizerD = optim.Adam(netD.parameters(), lr=args.lr_d, betas=(0.5, 0.999))
    optimizerG = optim.Adam(netG.parameters(), lr=args.lr_g, betas=(0.5, 0.999))

    fixed_noise = torch.randn(args.sample_size, args.nz, device=device)

    real_label = 1.0
    fake_label = 0.0

    start_time = time.time()
    last_sample_time = start_time
    last_ckpt_time = start_time
    iters = 0

    print("[TRAIN] Starting training loop. Time limit (s):", args.run_seconds)

    try:
        while True:
            for i, (data, _) in enumerate(dataloader):
                current_time = time.time()
                elapsed = current_time - start_time
                if elapsed >= args.run_seconds:
                    print("[TRAIN] Time limit reached.")
                    raise StopIteration

                netD.zero_grad()
                real_data = data.to(device)

                b_size = real_data.size(0)
            
                if i == 0:
                    print(f"[BATCH] Batch size: {b_size}, data shape: {real_data.shape}")

                # Train D on real
                label = torch.full((b_size,), real_label, dtype=torch.float, device=device)
                output_real = netD(real_data)
                errD_real = criterion(output_real, label)
                errD_real.backward()

                # Train D on fake
                noise = torch.randn(b_size, args.nz, device=device)
                fake = netG(noise)
                label.fill_(fake_label)
                output_fake = netD(fake.detach())
                errD_fake = criterion(output_fake, label)
                errD_fake.backward()

                errD = errD_real + errD_fake
                optimizerD.step()

                # Update G
                netG.zero_grad()
                label.fill_(real_label) 
                output = netD(fake)
                errG = criterion(output, label)
                errG.backward()
                optimizerG.step()

                iters += 1

                if iters % args.log_interval == 0:
                    print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] Iter {iters} | D_loss: {errD.item():.4f} | G_loss: {errG.item():.4f} | Elapsed(s): {int(elapsed)}")

                # save sample images periodically
                if (current_time - last_sample_time) >= args.sample_interval:
                    print(f"[SAMPLE] Saving sample at iter {iters}")
                    sample_and_save(netG, fixed_noise, str(samples_dir), iters, device, nrow=int(math.sqrt(args.sample_size)))
                    last_sample_time = current_time

                # save checkpoint periodically
                if (current_time - last_ckpt_time) >= args.ckpt_interval:
                    ckpt_path = ckpt_dir / f"dcgan_iter_{iters}.pth"
                    print("[CKPT] Saving checkpoint:", ckpt_path)
                    save_checkpoint({
                        "netG_state": netG.state_dict(),
                        "netD_state": netD.state_dict(),
                        "optimizerG": optimizerG.state_dict(),
                        "optimizerD": optimizerD.state_dict(),
                        "iters": iters,
                        "args": vars(args)
                    }, str(ckpt_path))
                    last_ckpt_time = current_time

                if args.max_iters > 0 and iters >= args.max_iters:
                    print("[TRAIN] Reached max_iters.")
                    raise StopIteration

            # end epoch
    except StopIteration:
        pass
    except KeyboardInterrupt:
        print("[TRAIN] Interrupted by user, saving final checkpoint...")
    finally:
        final_ckpt = ckpt_dir / "dcgan_final.pth"
        print("[TRAIN] Saving final checkpoint:", final_ckpt)
        save_checkpoint({
            "netG_state": netG.state_dict(),
            "netD_state": netD.state_dict(),
            "optimizerG": optimizerG.state_dict(),
            "optimizerD": optimizerD.state_dict(),
            "iters": iters,
            "args": vars(args)
        }, str(final_ckpt))

        # produce final samples
        print("[TRAIN] Producing final sample images...")
        sample_and_save(netG, fixed_noise, str(samples_dir), iters, device, nrow=int(math.sqrt(args.sample_size)))
        total_elapsed = time.time() - start_time
        print(f"[TRAIN] Done. Iters: {iters}. Total time (s): {int(total_elapsed)}")

# ---------------------------
# CLI
# ---------------------------
def parse_args():
    p = argparse.ArgumentParser(description="Train DCGAN for fashion images (time-limited).")
    p.add_argument("--data_root", type=str, required=True, help="Root folder containing images (walks subfolders)")
    p.add_argument("--out_dir", type=str, default="./output", help="Output dir for samples & checkpoints")
    p.add_argument("--image_size", type=int, default=128, help="Train image size (must be multiple of 16)")
    p.add_argument("--batch_size", type=int, default=32, help="Batch size")
    p.add_argument("--num_workers", type=int, default=4, help="Dataloader workers")
    p.add_argument("--nz", type=int, default=100, help="Latent vector size")
    p.add_argument("--ngf", type=int, default=128, help="Generator base channels")
    p.add_argument("--ndf", type=int, default=64, help="Discriminator base channels")
    p.add_argument("--lr_g", type=float, default=2e-4, help="Generator LR")
    p.add_argument("--lr_d", type=float, default=2e-4, help="Discriminator LR")
    p.add_argument("--seed", type=int, default=42, help="Random seed")
    p.add_argument("--run_seconds", type=int, default=10800, help="Seconds to run training (default 3 hours)")
    p.add_argument("--sample_interval", type=int, default=300, help="Seconds between saving sample images")
    p.add_argument("--ckpt_interval", type=int, default=1200, help="Seconds between saving checkpoints")
    p.add_argument("--sample_size", type=int, default=64, help="Number of samples to generate for grid")
    p.add_argument("--log_interval", type=int, default=50, help="Iterations between console logs")
    p.add_argument("--max_iters", type=int, default=0, help="Optional: stop after this many iterations (0=no limit)")
    p.add_argument("--force_cpu", action="store_true", help="Force CPU even if CUDA available")
    return p.parse_args()

# ---------------------------
# Main
# ---------------------------
if __name__ == "__main__":
    args = parse_args()
    make_dirs(args.out_dir)
    seed_everything(args.seed)
    train_dcgan(args)
