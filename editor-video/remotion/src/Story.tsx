import React from 'react';
import {AbsoluteFill, OffthreadVideo, Img, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Sequence, Easing} from 'remotion';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';

// ---------- tipos ----------
export type Word = {text: string; start: number; end: number};
type Base = {start: number; end: number};
export type El =
  | (Base & {type: 'headline'; top: string; bottom: string; kicker?: string})
  | (Base & {type: 'notify'; app: string; title: string; body: string; stamp?: string; stampAt?: number; y?: number})
  | (Base & {type: 'qr'; src: string; lote: string; y?: number})
  | (Base & {type: 'checklist'; title: string; items: {text: string; at: number}[]; y?: number})
  | (Base & {type: 'product'; src: string; side: 'left' | 'right'; h: number; y?: number; x?: number; rotate?: number;
      ring?: {x: number; y: number; r: number; at: number; label: string}})
  | (Base & {type: 'copies'; label: string; at: number; y?: number})
  | (Base & {type: 'verified'; title: string; body: string; y?: number})
  | (Base & {type: 'badge'; text: string; logo: string; y?: number})
  | (Base & {type: 'chat'; msgs: {from: 'cliente' | 'mahra'; text: string; at: number}[]; thumbs?: {src: string; at: number}[]; y?: number})
  | (Base & {type: 'actions'; saveAt: number; shareAt: number; y?: number});

export type StoryProps = {
  video: string; fg?: string; words: Word[]; keywords: string[]; elements: El[];
  durationSec: number; fps: number; width: number; height: number;
  logo: string; logoOpacity: number; captionY: number;
  end?: {bg: string; logo: string; top: string; bottom: string; sec: number};
};

const C = {bordo: '#8E0115', rose: '#C77A86', roseLight: '#E9B9C2', cream: '#F4EFF0', ink: '#2B1418'};
const SANS = 'Poppins';
const SERIF = 'Cormorant Garamond';

export const defaultStoryProps: StoryProps = {
  video: 'input.mp4', words: [], keywords: [], elements: [], durationSec: 10, fps: 30, width: 1080, height: 1920,
  logo: 'logo.png', logoOpacity: 0.45, captionY: 0.645,
};

// ---------- utilidades ----------
const useIn = (delay = 0, damping = 18) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping, stiffness: 150, mass: 0.8}});
};
const useOut = (dur: number) => {
  const f = useCurrentFrame();
  return interpolate(f, [dur - 8, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
};
const sec = (t: number, fps: number) => Math.round(t * fps);
const card: React.CSSProperties = {
  background: 'rgba(255,255,255,0.94)', borderRadius: 34, boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
  fontFamily: SANS, color: C.ink, backdropFilter: 'blur(10px)',
};

// ---------- legenda: uma palavra por vez ----------
const Caption: React.FC<{p: StoryProps}> = ({p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const t = frame / fps;
  const i = p.words.findIndex((w, k) => t >= w.start - 0.03 && t < (p.words[k + 1]?.start ?? w.end + 0.3) - 0.03);
  if (i < 0) return null;
  const w = p.words[i];
  if (t > w.end + 0.35) return null;
  const clean = w.text.replace(/[.,!?…]/g, '');
  const key = p.keywords.includes(clean.toLowerCase());
  const local = frame - sec(w.start, fps);
  const s = spring({frame: local, fps, config: {damping: 16, stiffness: 220}});
  return (
    <AbsoluteFill style={{alignItems: 'center', top: `${p.captionY * 100}%`}}>
      <div style={{
        fontFamily: key ? SERIF : SANS, fontStyle: key ? 'italic' : 'normal', fontWeight: key ? 600 : 600,
        fontSize: key ? 78 : 56, color: key ? C.roseLight : '#fff', letterSpacing: key ? 0 : 0.5,
        textShadow: '0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)',
        opacity: s, transform: `translateY(${interpolate(s, [0, 1], [14, 0])}px)`, filter: `blur(${interpolate(s, [0, 1], [4, 0])}px)`,
      }}>{clean.toLowerCase()}</div>
    </AbsoluteFill>
  );
};

// ---------- títulos (atrás da pessoa) ----------
const Headline: React.FC<{e: Extract<El, {type: 'headline'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const a = useIn(0); const b = useIn(5); const k = useIn(0, 20); const out = useOut(dur);
  const reveal = (s: number) => ({opacity: s * out, transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`, filter: `blur(${interpolate(s, [0, 1], [8, 0])}px)`});
  return (
    <AbsoluteFill style={{padding: `${p.height * 0.075}px ${p.width * 0.07}px`, alignItems: 'flex-start'}}>
      {e.kicker ? <div style={{...reveal(k), fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 5, textTransform: 'uppercase',
        color: C.cream, border: `2px solid ${C.roseLight}`, borderRadius: 40, padding: '6px 22px', marginBottom: 18}}>{e.kicker}</div> : null}
      <div style={{...reveal(a), fontFamily: SANS, fontWeight: 700, fontSize: 104, lineHeight: 0.98, color: '#fff', letterSpacing: -2,
        textShadow: '0 6px 30px rgba(0,0,0,0.35)'}}>{e.top}</div>
      <div style={{...reveal(b), fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 116, lineHeight: 1.0, color: C.roseLight,
        textShadow: '0 6px 30px rgba(0,0,0,0.35)'}}>{e.bottom}</div>
    </AbsoluteFill>
  );
};

// ---------- cards ----------
const Slot: React.FC<{y?: number; side?: 'left' | 'right'; children: React.ReactNode; s: number; out: number; p: StoryProps}> = ({y = 0.61, side = 'left', children, s, out, p}) => (
  <AbsoluteFill style={{top: p.height * y, alignItems: side === 'left' ? 'flex-start' : 'flex-end', padding: `0 ${p.width * 0.05}px`}}>
    <div style={{opacity: s * out, transform: `translateY(${interpolate(s, [0, 1], [50, 0])}px) scale(${interpolate(s, [0, 1], [0.92, 1])})`}}>{children}</div>
  </AbsoluteFill>
);

const Notify: React.FC<{e: Extract<El, {type: 'notify'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const s = useIn(0); const out = useOut(dur);
  const st = e.stampAt !== undefined ? spring({frame: frame - sec(e.stampAt - e.start, fps), fps, config: {damping: 9, stiffness: 200}}) : 0;
  return (
    <Slot y={e.y ?? 0.47} s={s} out={out} p={p}>
      <div style={{...card, width: p.width * 0.50, padding: '22px 24px', position: 'relative'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10}}>
          <div style={{width: 54, height: 54, borderRadius: 14, background: 'linear-gradient(135deg,#ff8a00,#e52e71)', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 30}}>%</div>
          <div style={{fontSize: 26, fontWeight: 600, color: '#888', letterSpacing: 1}}>{e.app}</div>
          <div style={{marginLeft: 'auto', fontSize: 24, color: '#aaa'}}>agora</div>
        </div>
        <div style={{fontSize: 30, fontWeight: 700}}>{e.title}</div>
        <div style={{fontSize: 26, fontWeight: 500, color: '#555', marginTop: 4}}>{e.body}</div>
        {e.stamp ? <div style={{position: 'absolute', right: -30, bottom: -40, transform: `rotate(-10deg) scale(${interpolate(st, [0, 1], [2.2, 1])})`, opacity: st,
          border: `5px solid ${C.bordo}`, color: C.bordo, background: 'rgba(255,255,255,0.92)', borderRadius: 16, padding: '8px 22px',
          fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 2, textTransform: 'uppercase'}}>{e.stamp}</div> : null}
      </div>
    </Slot>
  );
};

const QR: React.FC<{e: Extract<El, {type: 'qr'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const s = useIn(0); const out = useOut(dur);
  const scan = (frame % 50) / 50;
  return (
    <Slot y={e.y ?? 0.45} s={s} out={out} p={p}>
      <div style={{...card, width: p.width * 0.30, padding: 20, textAlign: 'center'}}>
        <div style={{position: 'relative'}}>
          <Img src={staticFile(e.src)} style={{width: '100%', borderRadius: 12, display: 'block'}} />
          <div style={{position: 'absolute', left: 0, right: 0, top: `${scan * 100}%`, height: 5, background: C.rose, boxShadow: `0 0 18px ${C.rose}`, opacity: 0.85}} />
        </div>
        <div style={{marginTop: 14, fontSize: 26, fontWeight: 600, color: C.bordo}}>✓ autenticidade</div>
        <div style={{fontSize: 24, color: '#666', marginTop: 2, letterSpacing: 2}}>{e.lote}</div>
      </div>
    </Slot>
  );
};

const Checklist: React.FC<{e: Extract<El, {type: 'checklist'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const s = useIn(0); const out = useOut(dur);
  return (
    <Slot y={e.y ?? 0.46} s={s} out={out} p={p}>
      <div style={{...card, width: p.width * 0.46, padding: '24px 26px'}}>
        <div style={{fontSize: 24, fontWeight: 600, letterSpacing: 3, color: '#999', textTransform: 'uppercase', marginBottom: 14}}>{e.title}</div>
        {e.items.map((it, i) => {
          const k = spring({frame: frame - sec(it.at - e.start, fps), fps, config: {damping: 12, stiffness: 200}});
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 18, margin: '12px 0', opacity: interpolate(k, [0, 1], [0.35, 1])}}>
              <div style={{width: 46, height: 46, borderRadius: 23, border: `3px solid ${C.rose}`, background: k > 0.5 ? C.bordo : 'transparent',
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, transform: `scale(${interpolate(k, [0, 1], [0.6, 1])})`}}>{k > 0.5 ? '✓' : ''}</div>
              <div style={{fontSize: 32, fontWeight: 600}}>{it.text}</div>
            </div>
          );
        })}
      </div>
    </Slot>
  );
};

const Product: React.FC<{e: Extract<El, {type: 'product'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const s = useIn(0, 14); const out = useOut(dur);
  const float = Math.sin(frame / 18) * 8;
  const h = p.height * e.h;
  const left = e.side === 'left';
  const ring = e.ring ? spring({frame: frame - sec(e.ring.at - e.start, fps), fps, config: {damping: 14}}) : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', bottom: p.height * (1 - (e.y ?? 0.9)), [left ? 'left' : 'right']: p.width * (e.x ?? 0.03), height: h,
        opacity: s * out, transform: `translateY(${interpolate(s, [0, 1], [h * 0.4, 0]) + float}px) rotate(${(e.rotate ?? 0) + interpolate(s, [0, 1], [left ? -12 : 12, 0])}deg)`,
        filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))'}}>
        <Img src={staticFile(e.src)} style={{height: '100%'}} />
        {e.ring ? <>
          <div style={{position: 'absolute', left: `${e.ring.x * 100}%`, top: `${e.ring.y * 100}%`, width: e.ring.r * 2, height: e.ring.r * 2,
            marginLeft: -e.ring.r, marginTop: -e.ring.r, borderRadius: '50%', border: `5px dashed ${C.roseLight}`, opacity: ring,
            transform: `scale(${interpolate(ring, [0, 1], [1.6, 1])}) rotate(${frame * 1.5}deg)`}} />
          <div style={{position: 'absolute', left: `${e.ring.x * 100}%`, top: `calc(${e.ring.y * 100}% + ${e.ring.r + 20}px)`, transform: `translateX(-30%) scale(${ring})`,
            ...card, borderRadius: 40, padding: '10px 24px', fontSize: 28, fontWeight: 600, whiteSpace: 'nowrap', color: C.bordo}}>{e.ring.label}</div>
        </> : null}
      </div>
    </AbsoluteFill>
  );
};

const Copies: React.FC<{e: Extract<El, {type: 'copies'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const s = useIn(0); const out = useOut(dur);
  const c = spring({frame: frame - sec(e.at - e.start, fps), fps, config: {damping: 15}});
  const seal = (dx: number, dy: number, o: number, key: number) => (
    <div key={key} style={{position: 'absolute', left: dx, top: dy, width: 210, height: 210, borderRadius: '50%', opacity: o,
      background: 'conic-gradient(from 0deg, #f7e7ea, #d9b1ba, #fff4d6, #c9d8f0, #f7e7ea)', border: `6px solid ${C.rose}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', fontFamily: SANS, color: C.bordo, boxShadow: '0 16px 40px rgba(0,0,0,0.35)'}}>
      <div style={{fontSize: 26, fontWeight: 700, letterSpacing: 2}}>ORIGINAL</div><div style={{fontSize: 44}}>✓</div><div style={{fontSize: 20, fontWeight: 600}}>LOTE 4N0525</div>
    </div>
  );
  return (
    <Slot y={e.y ?? 0.44} s={s} out={out} p={p}>
      <div style={{position: 'relative', width: 500, height: 300, transform: 'scale(0.85)', transformOrigin: 'top left'}}>
        {seal(interpolate(c, [0, 1], [0, 300]), 30, c * 0.95, 3)}
        {seal(interpolate(c, [0, 1], [0, 150]), 30, c * 0.95, 2)}
        {seal(0, 30, 1, 1)}
        <div style={{position: 'absolute', left: 0, top: 255, fontFamily: SANS, fontWeight: 700, fontSize: 34, color: '#fff', opacity: c,
          textShadow: '0 2px 12px rgba(0,0,0,0.6)'}}>{e.label}</div>
      </div>
    </Slot>
  );
};

const Verified: React.FC<{e: Extract<El, {type: 'verified'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const s = useIn(0); const out = useOut(dur);
  return (
    <Slot y={e.y ?? 0.47} s={s} out={out} p={p}>
      <div style={{...card, width: p.width * 0.50, padding: '20px 22px', display: 'flex', gap: 20, alignItems: 'center'}}>
        <div style={{width: 74, height: 74, borderRadius: 37, background: C.bordo, color: '#fff', fontSize: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>✓</div>
        <div><div style={{fontSize: 34, fontWeight: 700}}>{e.title}</div><div style={{fontSize: 28, color: '#666', fontWeight: 500}}>{e.body}</div></div>
      </div>
    </Slot>
  );
};

const Badge: React.FC<{e: Extract<El, {type: 'badge'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const s = useIn(0, 12); const out = useOut(dur);
  const R = 118; const chars = e.text.split('');
  return (
    <Slot y={e.y ?? 0.45} s={s} out={out} p={p}>
      <div style={{position: 'relative', width: R * 2 + 40, height: R * 2 + 40}}>
        <div style={{position: 'absolute', inset: 40, borderRadius: '50%', background: C.cream, boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
          <Img src={staticFile(e.logo)} style={{width: '78%'}} />
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: C.bordo, marginTop: 6}}>100%</div>
        </div>
        <div style={{position: 'absolute', left: R + 20, top: R + 20, transform: `rotate(${frame * 0.9}deg)`}}>
          {chars.map((ch, i) => (
            <span key={i} style={{position: 'absolute', fontFamily: SANS, fontWeight: 600, fontSize: 26, color: '#fff', letterSpacing: 0,
              transform: `rotate(${(i / chars.length) * 360}deg) translateY(${-R - 6}px)`, transformOrigin: '0 0', textShadow: '0 2px 8px rgba(0,0,0,0.6)'}}>{ch}</span>
          ))}
        </div>
      </div>
    </Slot>
  );
};

const Chat: React.FC<{e: Extract<El, {type: 'chat'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const s = useIn(0); const out = useOut(dur);
  return (
    <Slot y={e.y ?? 0.43} s={s} out={out} p={p}>
      <div style={{...card, width: p.width * 0.52, padding: '18px 20px', background: 'rgba(255,255,255,0.96)'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 14, borderBottom: '1px solid #eee', marginBottom: 10}}>
          <div style={{width: 52, height: 52, borderRadius: 26, background: C.bordo, color: C.cream, fontFamily: SERIF, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>M</div>
          <div><div style={{fontSize: 26, fontWeight: 700}}>mahra.br</div><div style={{fontSize: 20, color: '#2a9d4b'}}>● online</div></div>
        </div>
        {e.msgs.map((m, i) => {
          const k = spring({frame: frame - sec(m.at - e.start, fps), fps, config: {damping: 14, stiffness: 180}});
          const me = m.from === 'mahra';
          return (
            <div key={i} style={{display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start', margin: '10px 0', opacity: k, transform: `translateY(${interpolate(k, [0, 1], [20, 0])}px)`}}>
              <div style={{maxWidth: '86%', padding: '12px 18px', borderRadius: 24, fontSize: 26, fontWeight: 500,
                background: me ? C.bordo : '#efefef', color: me ? '#fff' : C.ink, borderBottomRightRadius: me ? 6 : 26, borderBottomLeftRadius: me ? 26 : 6}}>{m.text}</div>
            </div>
          );
        })}
        {e.thumbs ? <div style={{display: 'flex', justifyContent: 'flex-end', gap: 10}}>
          {e.thumbs.map((t, i) => {
            const k = spring({frame: frame - sec(t.at - e.start, fps), fps, config: {damping: 12}});
            return <div key={i} style={{width: 100, height: 118, borderRadius: 16, background: '#f6eef0', display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: k, transform: `scale(${k})`}}><Img src={staticFile(t.src)} style={{maxWidth: '80%', maxHeight: '85%'}} /></div>;
          })}
        </div> : null}
      </div>
    </Slot>
  );
};

const Actions: React.FC<{e: Extract<El, {type: 'actions'}>; dur: number; p: StoryProps}> = ({e, dur, p}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig(); const s = useIn(0); const out = useOut(dur);
  const pop = (at: number) => spring({frame: frame - sec(at - e.start, fps), fps, config: {damping: 8, stiffness: 220}});
  const btn = (icon: string, label: string, k: number) => (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
      <div style={{width: 112, height: 112, borderRadius: 56, background: k > 0.5 ? C.bordo : 'rgba(255,255,255,0.92)', color: k > 0.5 ? '#fff' : C.bordo,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 64, transform: `scale(${interpolate(k, [0, 0.5, 1], [1, 1.25, 1])})`,
        boxShadow: '0 16px 40px rgba(0,0,0,0.35)'}}>{icon}</div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 28, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.6)'}}>{label}</div>
    </div>
  );
  return (
    <Slot y={e.y ?? 0.45} s={s} out={out} p={p}>
      <div style={{display: 'flex', gap: 40}}>{btn('🔖', 'salvar', pop(e.saveAt))}{btn('➤', 'enviar', pop(e.shareAt))}</div>
    </Slot>
  );
};

const EndCard: React.FC<{e: NonNullable<StoryProps['end']>; p: StoryProps}> = ({e, p}) => {
  const s = useIn(0); const b = useIn(8); const c = useIn(14);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', flexDirection: 'column', opacity: s}}>
      <Img src={staticFile(e.bg)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
      <Img src={staticFile(e.logo)} style={{width: p.width * 0.6, position: 'relative', opacity: b, transform: `translateY(${interpolate(b, [0, 1], [30, 0])}px)`}} />
      <div style={{position: 'relative', marginTop: 50, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', opacity: c, transform: `translateY(${interpolate(c, [0, 1], [30, 0])}px)`}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 54, color: C.bordo}}>{e.top}</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 80, color: C.bordo}}>{e.bottom}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- composição ----------
export const Story: React.FC<StoryProps> = (p) => {
  const {fps} = useVideoConfig();
  const total = sec(p.durationSec, fps);
  const endF = p.end ? sec(p.end.sec, fps) : 0;
  const seq = (e: El, i: number, node: (d: number) => React.ReactNode) => {
    const from = sec(e.start, fps); const d = Math.max(1, sec(e.end, fps) - from);
    return <Sequence key={i} from={from} durationInFrames={d}>{node(d)}</Sequence>;
  };
  const front = (e: El, i: number) => {
    switch (e.type) {
      case 'notify': return seq(e, i, (d) => <Notify e={e} dur={d} p={p} />);
      case 'qr': return seq(e, i, (d) => <QR e={e} dur={d} p={p} />);
      case 'checklist': return seq(e, i, (d) => <Checklist e={e} dur={d} p={p} />);
      case 'product': return seq(e, i, (d) => <Product e={e} dur={d} p={p} />);
      case 'copies': return seq(e, i, (d) => <Copies e={e} dur={d} p={p} />);
      case 'verified': return seq(e, i, (d) => <Verified e={e} dur={d} p={p} />);
      case 'badge': return seq(e, i, (d) => <Badge e={e} dur={d} p={p} />);
      case 'chat': return seq(e, i, (d) => <Chat e={e} dur={d} p={p} />);
      case 'actions': return seq(e, i, (d) => <Actions e={e} dur={d} p={p} />);
      default: return null;
    }
  };
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <OffthreadVideo src={staticFile(p.video)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      {p.elements.map((e, i) => e.type === 'headline' ? seq(e, i, (d) => <Headline e={e} dur={d} p={p} />) : null)}
      {p.fg ? <OffthreadVideo src={staticFile(p.fg)} transparent muted style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
      {p.elements.map((e, i) => e.type !== 'headline' ? front(e, i) : null)}
      <Sequence durationInFrames={Math.max(1, total - endF)}><Caption p={p} /></Sequence>
      <Sequence durationInFrames={Math.max(1, total - endF)}>
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: p.height * 0.035}}>
          <Img src={staticFile(p.logo)} style={{width: p.width * 0.26, opacity: p.logoOpacity}} />
        </AbsoluteFill>
      </Sequence>
      {p.end ? <Sequence from={total - endF}><EndCard e={p.end} p={p} /></Sequence> : null}
    </AbsoluteFill>
  );
};
