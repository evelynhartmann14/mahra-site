#!/usr/bin/env python3
"""Compõe uma trilha original (sem direitos autorais): piano em arpejo + pad suave.
uso: trilha.py saida.wav --dur 50 [--bpm 76] [--clima elegante|alegre|misterio] [--seed 7]"""
import argparse, subprocess, wave, numpy as np
CLIMAS = {  # acordes em notas MIDI
    'elegante': [[53,57,60,64,67],[52,55,59,62,67],[50,53,57,60,64],[48,55,59,62,64]],  # Fmaj9 Em7 Dm9 Cmaj9
    'alegre':   [[48,55,60,64,67],[55,59,62,67,71],[57,60,64,69,72],[53,57,60,65,69]],  # C G Am F
    'misterio': [[45,52,57,60,64],[41,48,53,57,60],[43,50,55,59,62],[40,47,52,55,59]],  # Am F G Em
}
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--dur', type=float, default=50)
ap.add_argument('--bpm', type=float, default=76); ap.add_argument('--clima', default='elegante', choices=CLIMAS)
ap.add_argument('--seed', type=int, default=7); a = ap.parse_args()
sr = 48000; beat = 60 / a.bpm; bar = 4 * beat; n = int(sr * a.dur); prog = CLIMAS[a.clima]
L = np.zeros(n); R = np.zeros(n); pad = np.zeros(n); t_all = np.arange(n) / sr
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
k, t0 = 0, 0.0
while t0 < a.dur:
    ch = prog[k % 4]; s = int(t0 * sr); e = min(n, int((t0 + bar * 1.05) * sr)); tt = np.arange(e - s) / sr
    env = np.minimum(1, tt / 1.2) * np.clip((bar * 1.05 - tt) / 0.8, 0, 1)
    pad[s:e] += sum(np.sin(2 * np.pi * hz(m) * tt * d) for m in ch for d in (0.997, 1.003)) / len(ch) * env * 0.18
    t0 += bar; k += 1
y = np.empty_like(pad); acc = 0.0
for i, v in enumerate(pad): acc += 0.08 * (v - acc); y[i] = acc
def note(m, t, vel, side):
    s = int(t * sr); e = min(n, s + int(2.2 * sr)); tt = np.arange(e - s) / sr; f = hz(m)
    env = np.exp(-tt * 2.6) * np.minimum(1, tt / 0.006)
    sig = (np.sin(2*np.pi*f*tt) + 0.35*np.sin(4*np.pi*f*tt)*np.exp(-tt*4) + 0.12*np.sin(6*np.pi*f*tt)*np.exp(-tt*6)) * env * vel
    g = 0.5 + 0.25 * side; L[s:e] += sig * (1.5 - g); R[s:e] += sig * (g + 0.5)
rng = np.random.default_rng(a.seed); k, t0 = 0, 0.0
while t0 < a.dur - 1:
    ch = prog[k % 4]
    for j, p in enumerate([0, 2, 4, 3, 1, 3, 4, 2]):
        tt = t0 + j * beat / 2
        if tt < a.dur - 1: note(ch[p] + 12, tt + rng.uniform(0, .012), .11 * rng.uniform(.75, 1), rng.uniform(-1, 1))
    note(ch[0] - 12, t0, .10, 0); t0 += bar; k += 1
L += y; R += y
fade = np.minimum(1, t_all / 2.5) * np.clip((a.dur - t_all) / 3, 0, 1)
out = np.stack([L * fade, R * fade], 1); out /= np.abs(out).max() * 1.12
raw = a.out + '.raw.wav'
w = wave.open(raw, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close()
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af',
    'aecho=0.8:0.7:60|140:0.25|0.18,lowpass=f=9000,highpass=f=60,loudnorm=I=-18', a.out], check=True)
subprocess.run(['rm', '-f', raw])
