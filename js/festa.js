// A festa: balões (estouram com o dedo), confete, bandeirinhas, karaokê do Parabéns e o cartão.
import * as som from "./som.js";

const CORES = ["#ff8fb1", "#8fd3ff", "#ffe08a", "#b5f2a0", "#d3b6ff", "#ffb38a"];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FONTE = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';

export const F = { baloes: [], confete: [], bandeirasT0: 0, karaoke: null, cartao: null };
export function limpar() { F.baloes = []; F.confete = []; F.bandeirasT0 = 0; F.karaoke = null; F.cartao = null; }

export function soltarBaloes(W, H, n = 14) {
  for (let i = 0; i < n; i++) F.baloes.push({ x: rnd(0.05, 0.95) * W, y: H + rnd(40, 500), vy: rnd(0.8, 1.7), r: rnd(28, 46) * Math.min(W, H) / 800, cor: pick(CORES), ph: rnd(0, 6.28) });
}
export function chuvaDeConfete(W, n = 160) {
  for (let i = 0; i < n; i++) F.confete.push({ x: rnd(0, W), y: rnd(-400, -10), vx: rnd(-1, 1), vy: rnd(1.5, 3.5), rot: rnd(0, 6.28), vr: rnd(-0.2, 0.2), w: rnd(6, 11), h: rnd(3, 6), cor: pick(CORES.concat(["#ffffff", "#ffd23f"])) });
}
export function explosao(x, y, n = 40) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(2, 9); F.confete.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, rot: rnd(0, 6.28), vr: rnd(-0.3, 0.3), w: rnd(5, 10), h: rnd(3, 5), cor: pick(CORES), solto: true }); }
}

// pontas dos dedos (em pixels) estouram balões
export function estourar(pontos) {
  for (const b of F.baloes) {
    if (b.estourou) continue;
    if (pontos.some(p => Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.05)) { b.estourou = true; som.sfx.pop(); explosao(b.x, b.y, 24); }
  }
}

export function desenhar(ctx, W, H, now) {
  // bandeirinhas
  if (F.bandeirasT0) {
    const k = clamp((now - F.bandeirasT0) / 800, 0, 1), queda = (1 - Math.pow(1 - k, 3)) * 1;
    for (const [x0, x1, sag] of [[-20, W * 0.52, 60], [W * 0.48, W + 20, 60]]) {
      const pts = 12;
      for (let i = 0; i < pts; i++) {
        const t = (i + 0.5) / pts, x = x0 + (x1 - x0) * t, y = -60 + queda * (40 + Math.sin(t * Math.PI) * sag) + Math.sin(now * 0.002 + i) * 2;
        ctx.fillStyle = CORES[i % CORES.length];
        ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 34); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const t = i / 20, x = x0 + (x1 - x0) * t, y = -60 + queda * (40 + Math.sin(t * Math.PI) * sag); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
  // balões
  for (let i = F.baloes.length - 1; i >= 0; i--) {
    const b = F.baloes[i];
    if (b.estourou || b.y < -b.r * 4) { F.baloes.splice(i, 1); continue; }
    b.y -= b.vy; const x = b.x + Math.sin(now * 0.0012 + b.ph) * 14;
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, b.y + b.r * 1.15);
    for (let s = 1; s <= 6; s++) ctx.lineTo(x + Math.sin(now * 0.004 + s + b.ph) * 5, b.y + b.r * 1.15 + s * b.r * 0.4);
    ctx.stroke();
    const g = ctx.createRadialGradient(x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, x, b.y, b.r * 1.2);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, b.cor); g.addColorStop(1, shade(b.cor));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, b.y, b.r * 0.9, b.r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(b.cor); ctx.beginPath(); ctx.moveTo(x - 5, b.y + b.r * 1.15); ctx.lineTo(x + 5, b.y + b.r * 1.15); ctx.lineTo(x, b.y + b.r * 1.05); ctx.fill();
  }
  // confete
  for (let i = F.confete.length - 1; i >= 0; i--) {
    const c = F.confete[i];
    c.vy += c.solto ? 0.25 : 0.02; c.vx *= 0.99; c.x += c.vx + Math.sin(now * 0.003 + i) * 0.5; c.y += Math.min(c.vy, 4); c.rot += c.vr;
    if (c.y > H + 20) { F.confete.splice(i, 1); continue; }
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(1, Math.abs(Math.cos(now * 0.006 + i)));
    ctx.fillStyle = c.cor; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
  }
}

// karaokê: só "parabéns pra você" + o nome (a letra brasileira completa ainda tem direitos autorais)
export function iniciarKaraoke(nome, chamado, tocar) {
  // cada sílaba já traz o espaço depois dela quando a palavra termina (assim as palavras ficam juntas)
  const n = nome || "você";
  const verso = ["pa", "ra", "béns ", "pra ", "vo", "cê"];
  const meio = chamado === "nome" ? ["pa", "ra", "béns ", "pra ", "vo", "cê, ", n + "!"] : ["pa", "ra", "béns, ", "que", "ri", chamado === "querido" ? "do " : "da ", n + "!"];
  const linhas = [verso, verso, meio, [...verso.slice(0, 5), "cê!"]];
  F.karaoke = { linhas, notas: tocar.notas, fim: tocar.fim, LINHAS: som.LINHAS };
}
export function desenharKaraoke(ctx, W, H, now) {
  const k = F.karaoke;
  if (!k) return false;
  if (now > k.fim + 1200) { F.karaoke = null; return true; }   // acabou
  let atual = -1;
  for (const n of k.notas) if (now >= n.t) atual = n.i;
  const li = Math.max(0, k.LINHAS.findIndex(([a, b]) => atual >= a && atual < b));
  const [a] = k.LINHAS[li], silabas = k.linhas[li], y = H * 0.17;
  const fs = Math.round(Math.min(W, H) * 0.055);
  ctx.save();
  ctx.font = `bold ${fs}px ${FONTE}`; ctx.textBaseline = "middle";
  const larg = silabas.map(s => ctx.measureText(s).width), total = larg.reduce((s, v) => s + v, 0);
  let x = W / 2 - total / 2;
  silabas.forEach((s, i) => {
    const idx = a + i, cantada = atual >= idx, agora = atual === idx;
    ctx.lineWidth = fs * 0.16; ctx.strokeStyle = "rgba(60,20,50,.75)"; ctx.lineJoin = "round";
    const yy = y - (agora ? Math.sin(Math.min(1, (now - k.notas[idx].t) / 200) * Math.PI) * fs * 0.25 : 0);
    ctx.strokeText(s, x, yy);
    ctx.fillStyle = cantada ? "#ffe08a" : "#ffffff"; ctx.fillText(s, x, yy);
    if (agora) { ctx.fillStyle = "#ff8fb1"; ctx.beginPath(); ctx.arc(x + larg[i] / 2 - fs * 0.15, yy - fs * 0.75, fs * 0.14, 0, Math.PI * 2); ctx.fill(); }
    x += larg[i];
  });
  ctx.restore();
  return false;
}

// cartão (desenhado no canvas, assim também aparece no vídeo gravado)
export function abrirCartao(nome, idade, msg, chamado) { F.cartao = { nome, idade, msg, chamado, t0: performance.now() }; }
export function desenharCartao(ctx, W, H, now) {
  const c = F.cartao;
  if (!c) return;
  const k = clamp((now - c.t0) / 700, 0, 1), e = 1 - Math.pow(1 - k, 3);
  const w = Math.min(W * 0.86, 520), fs = Math.round(w * 0.075);
  ctx.save();
  ctx.font = `${Math.round(fs * 0.62)}px ${FONTE}`;
  const linhas = quebrar(ctx, c.msg || "que o seu dia seja tão doce quanto esse bolo! 🎂", w - 80).slice(0, 6);
  const h = Math.min(H * 0.7, 34 + fs * 1.6 + linhas.length * fs * 0.85 + fs * 2.6), x = W / 2 - w / 2, y = H * 0.12 + (1 - e) * H * 0.6;
  ctx.globalAlpha = e;
  ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 30;
  ctx.fillStyle = "#fff9f2"; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffb3cf"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.roundRect(x + 12, y + 12, w - 24, h - 24, 12); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillStyle = "#e0447a";
  ctx.font = `bold ${fs}px ${FONTE}`;
  const saud = c.chamado === "nome" ? `${c.nome || ""},` : `${c.chamado === "querido" ? "Querido" : "Querida"} ${c.nome || ""},`;
  ctx.fillText(saud.trim(), W / 2, y + 34);
  ctx.fillStyle = "#4a3040"; ctx.font = `${Math.round(fs * 0.62)}px ${FONTE}`;
  linhas.forEach((l, i) => ctx.fillText(l, W / 2, y + 34 + fs * 1.6 + i * fs * 0.85));
  ctx.fillStyle = "#e0447a"; ctx.font = `bold ${Math.round(fs * 0.8)}px ${FONTE}`;
  ctx.fillText(c.idade ? `🎉 ${c.idade} ${Number(c.idade) === 1 ? "aninho" : "anos"}! 🎉` : "🎉 feliz aniversário! 🎉", W / 2, y + h - fs * 1.8);
  ctx.restore();
}
function quebrar(ctx, txt, max) {
  const out = []; let linha = "";
  for (const p of txt.split(/\s+/)) {
    const t = linha ? linha + " " + p : p;
    if (ctx.measureText(t).width > max && linha) { out.push(linha); linha = p; } else linha = t;
  }
  if (linha) out.push(linha);
  return out;
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * 0.72));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
