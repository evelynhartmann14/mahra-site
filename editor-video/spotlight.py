#!/opt/video/bin/python
"""Luz e sombra: escurece o fundo (MediaPipe selfie multiclass), vinheta suave e realce leve na pessoa.
Gera o vídeo tratado e, opcionalmente, a pessoa recortada (webm com alfa) para texto atrás dela."""
import sys, subprocess, json, argparse, cv2, numpy as np
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
ap = argparse.ArgumentParser(); ap.add_argument('input'); ap.add_argument('output'); ap.add_argument('--fg')
ap.add_argument('--bg', type=float, default=0.5, help='brilho do fundo (0-1)'); ap.add_argument('--warm', type=float, default=0.03)
a = ap.parse_args()
info = json.loads(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','json',a.input],capture_output=True,text=True).stdout)['streams'][0]
W, H = info['width'], info['height']; fps = info['r_frame_rate']
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=BaseOptions(model_asset_path='/opt/video-models/mediapipe/selfie_multiclass.tflite'), output_confidence_masks=True))
yy, xx = np.mgrid[0:H, 0:W]
vig = np.clip(1 - 0.38 * (((xx - W/2)/(W/2))**2 + ((yy - H*0.38)/(H*0.62))**2), 0.35, 1).astype(np.float32)[..., None]
enc = lambda args: subprocess.Popen(args, stdin=subprocess.PIPE)
out = enc(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',fps,'-i','-','-i',a.input,'-map','0:v','-map','1:a?','-c:a','copy',
           '-c:v','libx264','-crf','16','-preset','medium','-pix_fmt','yuv420p',a.output])
fg = enc(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',fps,'-i','-','-c:v','libvpx-vp9','-pix_fmt','yuva420p',
          '-b:v','0','-crf','32','-row-mt','1','-deadline','realtime','-cpu-used','8',a.fg]) if a.fg else None
cap = cv2.VideoCapture(a.input); prev = None; n = 0
warm = np.array([1 - a.warm, 1.0, 1 + a.warm], np.float32)  # BGR
while True:
    ok, f = cap.read()
    if not ok: break
    r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(f, cv2.COLOR_BGR2RGB)))
    m = 1 - r.confidence_masks[0].numpy_view().astype(np.float32)
    m = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
    prev = m if prev is None else 0.55 * m + 0.45 * prev            # suaviza no tempo (sem tremer)
    mm = cv2.GaussianBlur(np.clip((prev - 0.15) / 0.7, 0, 1), (0, 0), 5)[..., None]
    ff = f.astype(np.float32)
    person = np.clip(ff * 1.03 * warm, 0, 255)
    back = ff * a.bg * vig
    out.stdin.write((person * mm + back * (1 - mm)).astype(np.uint8).tobytes())
    if fg:
        hard = cv2.GaussianBlur(np.clip((prev - 0.35) / 0.3, 0, 1), (0, 0), 2)
        fg.stdin.write(np.dstack([(person * mm + back * (1 - mm)).astype(np.uint8), (hard * 255).astype(np.uint8)]).tobytes())
    n += 1
    if n % 150 == 0: print(n, 'quadros', flush=True)
for p in (out, fg):
    if p: p.stdin.close(); p.wait()
print('ok', a.output)
