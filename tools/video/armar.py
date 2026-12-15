# Arma el MP4 para redes a partir de lo que grabó grabar.cjs: 1920×1080, 30 cuadros, H.264 con bitrate alto (Twitter guarda
# su mejor versión si recibe 1080p), sonidos del juego en sincronía y, si se pide, música de fondo que baja cuando suena un efecto.
#   python3 tools/video/armar.py <carpeta> <salida.mp4> [--desde S] [--hasta S] [--musica archivo] [--volumen-musica 1.0]
import argparse, json, os, subprocess

ap = argparse.ArgumentParser()
ap.add_argument('carpeta'); ap.add_argument('salida')
ap.add_argument('--desde', type=float, default=0); ap.add_argument('--hasta', type=float)
ap.add_argument('--musica'); ap.add_argument('--volumen-musica', type=float, default=1.0)
o = ap.parse_args()
ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
d = json.load(open(os.path.join(o.carpeta, 'datos.json'))); fr = d['frames']
assert fr, 'no hay cuadros'
t0 = fr[0][0]
with open(os.path.join(o.carpeta, 'lista.txt'), 'w') as f:
    for i, (t, name) in enumerate(fr):
        f.write(f"file '{name}'\nduration {(fr[i + 1][0] - t) if i + 1 < len(fr) else 1.5:.4f}\n")
    f.write(f"file '{fr[-1][1]}'\n")
a = o.desde; z = min(o.hasta or 1e9, fr[-1][0] - t0 + 1.5); total = z - a
assert total > 0, 'el tramo está vacío'

args = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'lista.txt']
filt, n = [], len(d['snd'])
for k, (t, url, v) in enumerate(d['snd']):
    args += ['-i', os.path.join(ASSETS, url.split('/', 3)[3])]  # http://host/<ruta en assets>
    ms = int((t - t0) * 1000)
    filt.append(f'[{k + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{k}]')
fx = ''.join(f'[s{k}]' for k in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,' if n else 'anullsrc=r=48000:cl=stereo,'
filt.append(fx + f'apad,atrim={a:.2f}:{z:.2f},asetpts=PTS-STARTPTS[fx]')
if o.musica:
    args += ['-i', os.path.abspath(o.musica)]
    filt.append(f'[{n + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={o.volumen_musica},apad,atrim=0:{total:.2f},afade=t=in:d=1.5[m]')
    # la música se corre cuando suena un efecto, para que Apocalipsis no quede tapado
    filt.append('[fx]asplit[fx1][sc];[m][sc]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=450[md];[fx1][md]amix=inputs=2:normalize=0[mez]')
else:
    filt.append('[fx]anull[mez]')
filt.append(f'[mez]alimiter=limit=0.95,afade=t=out:st={total - 1.2:.2f}:d=1.2[a]')
filt.append(f'[0:v]trim={a:.2f}:{z:.2f},setpts=PTS-STARTPTS,fps=30,scale=1920:1080:flags=lanczos,format=yuv420p,'
            f'fade=t=in:st=0:d=0.5,fade=t=out:st={total - 0.8:.2f}:d=0.8[v]')
args += ['-filter_complex', ';'.join(filt), '-map', '[v]', '-map', '[a]',
         '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '16', '-maxrate', '25M', '-bufsize', '50M',
         '-profile:v', 'high', '-level', '4.2', '-g', '60', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
         '-movflags', '+faststart', '-t', f'{total:.2f}', os.path.abspath(o.salida)]
subprocess.run(args, cwd=o.carpeta, check=True)
print(o.salida, f'{total:.1f} s')
