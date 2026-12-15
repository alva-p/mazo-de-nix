# Arma el MP4 (1280×720, 30 cuadros, con sonido) a partir de lo que grabó grabar.cjs; desde y hasta en segundos, para quedarse con un tramo.
#   python3 tools/video/armar.py <carpeta> <salida.mp4> [desde] [hasta]
import json, os, subprocess, sys

src, dest = sys.argv[1], os.path.abspath(sys.argv[2])
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
d = json.load(open(os.path.join(src, 'datos.json'))); fr = d['frames']; t0 = fr[0][0]
assert fr, 'no hay cuadros'
with open(os.path.join(src, 'lista.txt'), 'w') as f:
    for i, (t, name) in enumerate(fr):
        f.write(f"file '{name}'\nduration {(fr[i + 1][0] - t) if i + 1 < len(fr) else 1.5:.4f}\n")
    f.write(f"file '{fr[-1][1]}'\n")
full = fr[-1][0] - t0 + 1.5
a = float(sys.argv[3]) if len(sys.argv) > 3 else 0
z = min(float(sys.argv[4]), full) if len(sys.argv) > 4 else full
total = z - a
args = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt']
filt = []
for k, (t, url, v) in enumerate(d['snd']):
    args += ['-i', os.path.join(ASSETS, url.split('/', 3)[3])]  # http://host/<ruta en assets>
    ms = int((t - t0) * 1000)
    filt.append(f'[{k + 1}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{k}]')
n = len(d['snd'])
audio = ''.join(f'[s{k}]' for k in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,' if n else 'anullsrc=r=44100:cl=stereo,'
filt.append(audio + f'apad,atrim={a:.2f}:{z:.2f},asetpts=PTS-STARTPTS,afade=t=out:st={total - 1.0:.2f}:d=1.0[a]')
filt.append(f'[0:v]trim={a:.2f}:{z:.2f},setpts=PTS-STARTPTS,fps=30,scale=1280:720:flags=lanczos,format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st={total - 0.8:.2f}:d=0.8[v]')
args += ['-filter_complex', ';'.join(filt), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
         '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', f'{total:.2f}', dest]
subprocess.run(args, cwd=src, check=True)
print(dest, f'{total:.1f} s')
