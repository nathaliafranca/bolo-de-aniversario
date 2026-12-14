// Sons sintetizados, a melodia do Parabéns, o microfone (sopro) e o gravador de vídeo.
let actx = null, master = null, verb = null, noiseBuf = null, gravDest = null;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function iniciarSom() {
  if (actx) { actx.resume(); return; }
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain(); master.gain.value = 0.6;
  const comp = actx.createDynamicsCompressor();
  master.connect(comp).connect(actx.destination);
  gravDest = actx.createMediaStreamDestination();      // tudo que toca também vai pro vídeo gravado
  comp.connect(gravDest);
  verb = actx.createConvolver();
  const len = actx.sampleRate * 2, ir = actx.createBuffer(2, len, actx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  verb.buffer = ir;
  const wet = actx.createGain(); wet.gain.value = 0.25; verb.connect(wet).connect(master);
  noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}

function env(g, t, pico, dur, ataque = 0.006) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tom(f, t, dur, tipo = "sine", vol = 0.2, f2 = null) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, vol, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function ruido(t, dur, f1, f2, vol, tipo = "bandpass") {
  const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; fl.type = tipo; fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, vol, dur, Math.min(0.02, dur * 0.2));
  s.connect(fl).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
// caixinha de música (FM suave) pra melodia
function caixinha(m, t, dur = 1.2, vol = 0.22) {
  const f = hz(m), car = actx.createOscillator(), mod = actx.createOscillator(), mg = actx.createGain(), g = actx.createGain();
  car.frequency.value = f; mod.frequency.value = f * 3.5;
  mg.gain.setValueAtTime(f * 1.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + dur);
  mod.connect(mg).connect(car.frequency);
  env(g, t, vol, dur); car.connect(g); g.connect(master); g.connect(verb);
  car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
}
const T = () => actx.currentTime;
export const sfx = {
  tum() { if (actx) { tom(140, T(), 0.25, "sine", 0.45, 60); ruido(T(), 0.15, 600, 200, 0.2, "lowpass"); } },     // andar caindo
  splash() { if (actx) ruido(T(), 0.6, 500, 1800, 0.18); },                                                   // cobertura
  plim(i = 0) { if (actx) caixinha(84 + [0, 2, 4, 7, 9, 12][i % 6], T(), 0.5, 0.1); },                       // confeito / vela
  fosforo() { if (!actx) return; ruido(T(), 0.25, 3000, 900, 0.3); tom(900, T() + 0.05, 0.3, "sine", 0.05, 1800); },
  sopro() { if (actx) ruido(T(), 0.35, 900, 300, 0.25, "lowpass"); },
  pop() { if (!actx) return; ruido(T(), 0.07, 2500, 700, 0.55); tom(500, T(), 0.08, "triangle", 0.2, 120); },
  festa() { if (!actx) return; const t = T(); [72, 76, 79, 84].forEach((m, i) => caixinha(m, t + i * 0.09, 0.8, 0.2)); },
};

// "Parabéns": melodia de domínio público (Good Morning to All, 1893). Devolve o horário de cada nota
// (em ms, no relógio da página) pro karaokê acompanhar.
const MELODIA = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]];
const ACORDES = [[0, 48], [3, 43], [6, 43], [9, 48], [12, 48], [15, 41], [18, 48], [19.5, 43], [21, 48]];
export const LINHAS = [[0, 6], [6, 12], [12, 19], [19, 25]];       // quais notas formam cada linha da letra
export function tocarParabens(beatMs = 520) {
  if (!actx) return null;
  const inicio = T() + 0.3, agoraMs = performance.now() + 300, notas = [];
  let b = 0;
  MELODIA.forEach(([m, d], i) => { caixinha(m, inicio + b * beatMs / 1000, Math.max(0.5, d * beatMs / 1000 * 1.3)); notas.push({ i, t: agoraMs + b * beatMs, d: d * beatMs }); b += d; });
  for (const [bb, m] of ACORDES) { tom(hz(m), inicio + bb * beatMs / 1000, 1.4, "triangle", 0.1); tom(hz(m + 7), inicio + bb * beatMs / 1000, 1.4, "sine", 0.05); }
  return { notas, fim: agoraMs + b * beatMs };
}

// ---------- microfone (sopro) ----------
let micStream = null, analyser = null, tbuf, fbuf, micSrc = null;
export async function abrirMic() {
  if (analyser) return true;
  iniciarSom();
  micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  micSrc = actx.createMediaStreamSource(micStream);
  analyser = actx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.3;
  micSrc.connect(analyser);
  tbuf = new Float32Array(analyser.fftSize); fbuf = new Uint8Array(analyser.frequencyBinCount);
  return true;
}
export const temMic = () => !!analyser;
export function lerMic() {
  if (!analyser) return { rms: 0, grave: 0, agudo: 0 };
  analyser.getFloatTimeDomainData(tbuf);
  let s = 0; for (const v of tbuf) s += v * v;
  analyser.getByteFrequencyData(fbuf);
  const hzBin = actx.sampleRate / analyser.fftSize;
  const banda = (a, b) => { let t = 0, n = 0; for (let i = Math.floor(a / hzBin); i < Math.min(fbuf.length, b / hzBin); i++) { t += fbuf[i]; n++; } return n ? t / n / 255 : 0; };
  return { rms: Math.sqrt(s / tbuf.length), grave: banda(60, 600), agudo: banda(3000, 9000) };
}

// ---------- gravador: a tela + o som (música, efeitos e o microfone, se estiver ligado) ----------
export function gravar(canvas) {
  iniciarSom();
  const tipos = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
  const mime = tipos.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) ?? "";
  const mix = actx.createGain();
  mix.connect(gravDest);
  if (micSrc) micSrc.connect(mix);                     // sua voz cantando entra no vídeo (mas não sai no alto-falante)
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...gravDest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5_000_000 } : undefined);
  const partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  rec.start(500);
  return {
    parar: () => new Promise(res => {
      rec.onstop = () => {
        if (micSrc) try { micSrc.disconnect(mix); } catch {}
        const tipo = rec.mimeType || mime || "video/webm";
        res({ url: URL.createObjectURL(new Blob(partes, { type: tipo })), ext: tipo.includes("mp4") ? "mp4" : "webm" });
      };
      rec.stop();
    }),
  };
}
