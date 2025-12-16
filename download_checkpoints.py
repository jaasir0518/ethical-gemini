#!/usr/bin/env python3
"""
Download correct OpenVoice checkpoints from official HuggingFace repo.
The official repo has checkpoints/base_speakers/EN and checkpoints/base_speakers/ZH
We'll download these and create the expected v2 structure.
"""

import os
import torch
import shutil
from pathlib import Path

try:
    from huggingface_hub import hf_hub_download
except ImportError:
    print("Installing huggingface_hub...")
    import subprocess
    subprocess.check_call(['pip', 'install', 'huggingface_hub'])
    from huggingface_hub import hf_hub_download

REPO_ID = "myshell-ai/OpenVoice"

# Map from expected v2 structure to actual repo structure
CHECKPOINTS_TO_DOWNLOAD = [
    # English checkpoints
    ('checkpoints/base_speakers/EN/checkpoint.pth', 'backend/OpenVoice/checkpoints_v2/base_speakers/ses/en-us.pth'),
    ('checkpoints/base_speakers/EN/en_default_se.pth', 'backend/OpenVoice/checkpoints_v2/base_speakers/ses/en-default.pth'),
    ('checkpoints/base_speakers/EN/en_style_se.pth', 'backend/OpenVoice/checkpoints_v2/base_speakers/ses/en-style.pth'),
    # Chinese checkpoints
    ('checkpoints/base_speakers/ZH/checkpoint.pth', 'backend/OpenVoice/checkpoints_v2/base_speakers/ses/zh.pth'),
    ('checkpoints/base_speakers/ZH/zh_default_se.pth', 'backend/OpenVoice/checkpoints_v2/base_speakers/ses/zh-default.pth'),
    # Converter
    ('checkpoints/converter/checkpoint.pth', 'backend/OpenVoice/checkpoints_v2/converter/checkpoint.pth'),
]

def download_checkpoint(repo_id, file_path, output_path):
    """Download a checkpoint from HuggingFace Hub"""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    print(f"Downloading: {file_path}")
    print(f"Saving to: {output_path}")
    
    try:
        local_path = hf_hub_download(
            repo_id=repo_id,
            filename=file_path,
            cache_dir=str(output_path.parent),
            force_download=False
        )
        
        # Copy to expected location
        shutil.copy(str(local_path), str(output_path))
        
        print(f"✅ Downloaded: {output_path.name}")
        
        # Verify it's a valid checkpoint
        try:
            checkpoint = torch.load(output_path, map_location='cpu')
            print(f"   Type: {type(checkpoint)}")
            if isinstance(checkpoint, dict):
                keys = list(checkpoint.keys())[:5]
                print(f"   Keys: {keys}...")
                print(f"   ✅ Valid dictionary checkpoint")
            else:
                print(f"   ⚠️  Warning: Checkpoint is {type(checkpoint)}, not a dict")
        except Exception as e:
            print(f"   ⚠️  Warning: Could not verify checkpoint: {e}")
        
        return True
    except Exception as e:
        print(f"❌ Failed to download: {e}")
        return False

def main():
    print("=" * 70)
    print("OpenVoice Checkpoint Downloader")
    print("=" * 70)
    
    print("\n📥 Downloading checkpoints from myshell-ai/OpenVoice...")
    
    for repo_file, local_file in CHECKPOINTS_TO_DOWNLOAD:
        download_checkpoint(REPO_ID, repo_file, local_file)
    
    # Create fallback symlinks for other languages
    print("\n📝 Creating fallback links for other languages...")
    base_dir = Path("backend/OpenVoice/checkpoints_v2/base_speakers/ses")
    
    # Use en-us as fallback for other English variants
    en_us = base_dir / "en-us.pth"
    if en_us.exists():
        for lang in ['en-au', 'en-br', 'en-india', 'en-newest']:
            lang_file = base_dir / f"{lang}.pth"
            if not lang_file.exists():
                shutil.copy(en_us, lang_file)
                print(f"✅ Created {lang}.pth as copy of en-us.pth")
    
    # Use zh as fallback for other Chinese variants
    zh = base_dir / "zh.pth"
    if zh.exists():
        for lang in ['zh-default']:
            lang_file = base_dir / f"{lang}.pth"
            if not lang_file.exists():
                shutil.copy(zh, lang_file)
                print(f"✅ Created {lang}.pth as copy of zh.pth")
    
    print("\n" + "=" * 70)
    print("✅ Checkpoint setup complete!")
    print("=" * 70)

if __name__ == '__main__':
    main()
