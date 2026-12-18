"""Offline MLX Whisper. Decode a short clip via stdin without opening a file URL."""
from pathlib import Path
import os, sys, subprocess, tempfile
os.environ.update(HF_HUB_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1')
import numpy as np
import mlx_whisper
models=Path(os.environ.get('HF_HUB_CACHE',str(Path.home()/'.cache/huggingface/hub')))
snapshots=list((models/'models--mlx-community--whisper-large-v3-turbo-8bit/snapshots').glob('*/model.safetensors'))
if not snapshots:
    sys.exit('No offline speech model')
weight=max(snapshots,key=lambda x:x.stat().st_mtime)
pcm=subprocess.run(['ffmpeg','-nostdin','-v','error','-protocol_whitelist','pipe','-i','pipe:0','-t','91','-vn','-ac','1','-ar','16000','-f','s16le','pipe:1'],stdin=sys.stdin,stdout=subprocess.PIPE,check=True,timeout=20).stdout
audio=np.frombuffer(pcm,dtype='<i2').astype(np.float32)/32768
if len(audio)<3200 or len(audio)>90*16000 or float(np.max(np.abs(audio)))<.002:
    sys.exit('Empty or too long')
with tempfile.TemporaryDirectory() as d:
    src=Path(d)
    (src/'weights.safetensors').symlink_to(weight)
    (src/'config.json').symlink_to(weight.parent/'config.json')
    result=mlx_whisper.transcribe(audio,path_or_hf_repo=str(src),language='zh',verbose=None,temperature=0.0,initial_prompt=os.environ.get('SUMA_TERMS', 'SUMA College'))
    print(result['text'].strip())
