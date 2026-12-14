// O bolo: andares que caem e quicam, recheio aparecendo na lateral, cobertura que escorre,
// decoração que chove e velas com chama de verdade. Desenho "2,5D": cilindros vistos um pouco de cima.
import * as som from "./som.js";

export const SABORES = {
  chocolate: { nome: "chocolate", massa: "#5b3321", recheio: "#c99566" },
  brigadeiro: { nome: "brigadeiro", massa: "#4a2a1a", recheio: "#2e170c" },
  morango: { nome: "morango", massa: "#f7e3c9", recheio: "#e0445c" },
  baunilha: { nome: "baunilha", massa: "#f4dca8", recheio: "#fff3d6" },
  redvelvet: { nome: "red velvet", massa: "#a3202f", recheio: "#fff1e4" },
  limao: { nome: "limão", massa: "#f6e8aa", recheio: "#bfe36b" },
};
export const COBERTURAS = { rosa: "#ffb3cf", chocolate: "#6e3d24", branco: "#fff8ef", azul: "#a9d8ff", lilas: "#d6bcff", menta: "#b8f0d6" };
export const DECORACOES = ["granulado", "morangos", "confeitos", "estrelinhas"];
const K = 0.3;                                         // achatamento: quanto vemos "de cima"
const COR_VELAS = ["#ff8fb1", "#8fd3ff", "#ffe08a", "#b5f2a0", "#d3b6ff"];
const COR_GRANULADO = ["#ff5c8a", "#ffd23f", "#3ec1ff", "#7be07b", "#b07cff", "#ffffff"];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export let B = null;
export function novoBolo(cfg) {
  const raios = [1, 0.74, 0.54].slice(0, cfg.andares), alturas = [0.5, 0.42, 0.36].slice(0, cfg.andares);
  B = {
    cfg, andares: raios.map((r, i) => ({ r, h: alturas[i], visivel: false, off: 0, vy: 0, squash: 0, t0: 0 })),
    cobT0: 0, decT0: 0, velT0: 0, pingos: [], decor: [], velas: [], fumaca: [], faiscas: [],
  };
  B.andares.forEach((t, i) => {
    const n = Math.round(10 + t.r * 8);
    for (let k = 0; k < n; k++) B.pingos.push({ i, a: Math.PI * (k + rnd(0.2, 0.8)) / n, len: rnd(0.15, 0.55) * t.h, w: rnd(0.05, 0.09), atraso: rnd(0, 700) });
  });
  const tipo = cfg.decoracao;
  B.andares.forEach((t, i) => {
    const n = tipo === "morangos" ? Math.round(6 + t.r * 4) : Math.round(70 * t.r);
    for (let k = 0; k < n; k++) {
      const ang = tipo === "morangos" ? (k / n) * Math.PI * 2 : rnd(0, Math.PI * 2);
      const u = tipo === "morangos" ? 0.82 : Math.sqrt(Math.random()) * 0.9;
      B.decor.push({ i, ang, u, atraso: rnd(0, 900), rot: rnd(0, Math.PI), cor: COR_GRANULADO[(Math.random() * COR_GRANULADO.length) | 0], tipo });
    }
  });
  if (cfg.velas === "numero") {
    const dig = String(clamp(cfg.idade, 0, 99)).split("");
    dig.forEach((d, k) => B.velas.push({ x: (k - (dig.length - 1) / 2) * 0.42, z: 0.05, digito: d, aceso: false, vida: 1, cor: COR_VELAS[k % 5], resist: rnd(0.8, 1.3) }));
  } else {
    const n = clamp(cfg.idade, 1, 12);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.3, rr = n === 1 ? 0 : 0.55;
      B.velas.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, aceso: false, vida: 1, cor: COR_VELAS[k % 5], resist: rnd(0.8, 1.3) });
    }
  }
  return B;
}

// ---------- passos da montagem ----------
export function soltarAndar(i) {
  const t = B?.andares[i];
  if (!t || t.visivel) return false;
  t.visivel = true; t.off = -900; t.vy = 0; t.t0 = performance.now();
  return true;
}
export const andaresVisiveis = () => B ? B.andares.filter(a => a.visivel).length : 0;
export function cobrir() { if (!B.cobT0) { B.cobT0 = performance.now(); som.sfx.splash(); return true; } return false; }
export function decorar() { if (!B.decT0) { B.decT0 = performance.now(); return true; } return false; }
export function colocarVelas() { if (!B.velT0) { B.velT0 = performance.now(); return true; } return false; }
export function acenderProxima() {
  const v = B.velas.find(v => !v.aceso);
  if (!v) return null;
  v.aceso = true; v.vida = 1; v.acesaEm = performance.now();
  som.sfx.fosforo();
  return v;
}
export const todasAcesas = () => B.velas.length && B.velas.every(v => v.aceso);
export const algumaAcesa = () => B.velas.some(v => v.aceso);

// ---------- desenho ----------
// g = { cx, base (y do centro do prato), R (raio do andar de baixo em px) }
export function desenhar(ctx, g, now, vento) {
  const { cx, base, R } = g;
  // prato
  const pr = R * 1.28;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(cx, base + R * 0.08, pr * 1.02, pr * K * 1.1, 0, 0, Math.PI * 2); ctx.fill();
  const gp = ctx.createLinearGradient(cx - pr, 0, cx + pr, 0);
  gp.addColorStop(0, "#c9ced8"); gp.addColorStop(0.45, "#ffffff"); gp.addColorStop(1, "#aeb4c0");
  ctx.fillStyle = gp; ctx.beginPath(); ctx.ellipse(cx, base, pr, pr * K, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();

  let yb = base, topo = null;
  B.andares.forEach((t, i) => {
    if (!t.visivel) return;
    // física da queda: gravidade, quique e "achatadinha" ao bater
    if (t.off < 0 || t.vy !== 0) {
      t.vy += 2.2; t.off += t.vy;
      if (t.off >= 0) {
        if (t.vy > 6) { t.squash = Math.min(1, t.vy / 40); som.sfx.tum(); t.vy = -t.vy * 0.28; t.off = 0; }
        else { t.vy = 0; t.off = 0; }
      }
    }
    t.squash *= 0.86;
    const r = t.r * R * (1 + t.squash * 0.1), h = t.h * R * (1 - t.squash * 0.22);
    const yBot = yb + t.off, yTop = yBot - h;
    andar(ctx, cx, yTop, yBot, r, t, i, now);
    yb -= t.h * R;
    topo = { yTop, r };
  });
  if (topo) { decoracao(ctx, cx, base, R, now); velas(ctx, cx, topo, R, now, vento); }
  fumacaEFaiscas(ctx);
}

function andar(ctx, cx, yTop, yBot, r, t, i, now) {
  const sab = SABORES[B.cfg.sabor], cob = COBERTURAS[B.cfg.cobertura];
  const h = yBot - yTop;
  // lateral (com o recheio aparecendo em faixas)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - r, yTop); ctx.lineTo(cx - r, yBot);
  ctx.ellipse(cx, yBot, r, r * K, 0, Math.PI, 0, true);
  ctx.lineTo(cx + r, yTop);
  ctx.ellipse(cx, yTop, r, r * K, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = sab.massa; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = sab.recheio; ctx.lineWidth = h * 0.09;
  for (const f of [0.36, 0.68]) { ctx.beginPath(); ctx.ellipse(cx, yTop + h * f, r, r * K, 0, 0, Math.PI); ctx.stroke(); }
  const sh = ctx.createLinearGradient(cx - r, 0, cx + r, 0);   // sombra nas bordas e brilho de um lado
  sh.addColorStop(0, "rgba(0,0,0,.35)"); sh.addColorStop(0.3, "rgba(255,255,255,.08)"); sh.addColorStop(0.55, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.4)");
  ctx.fillStyle = sh; ctx.fillRect(cx - r, yTop - r * K, r * 2, h + r * K * 2.2);
  ctx.restore();

  // topo: massa, depois a cobertura se espalhando do centro
  ctx.fillStyle = shade(sab.massa, 18); ctx.beginPath(); ctx.ellipse(cx, yTop, r, r * K, 0, 0, Math.PI * 2); ctx.fill();
  const cobP = B.cobT0 ? clamp((now - B.cobT0 - i * 250) / 700, 0, 1) : 0;
  if (cobP > 0) {
    ctx.fillStyle = cob;
    ctx.beginPath(); ctx.ellipse(cx, yTop, r * (0.3 + 0.72 * cobP), r * K * (0.3 + 0.72 * cobP), 0, 0, Math.PI * 2); ctx.fill();
    // pingos escorrendo pela frente
    for (const p of B.pingos) {
      if (p.i !== i) continue;
      const pp = clamp((now - B.cobT0 - 500 - i * 250 - p.atraso) / 1100, 0, 1);
      if (pp <= 0) continue;
      const e = 1 - Math.pow(1 - pp, 3), x = cx + Math.cos(p.a) * r, y = yTop + Math.sin(p.a) * r * K, w = p.w * r, L = Math.min(p.len * r * e, h * 0.85);
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - 4, w, L + 4, [0, 0, w / 2, w / 2]); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y + L, w * 0.62, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = cob; ctx.lineWidth = Math.max(3, h * 0.08);   // "lábio" da cobertura na borda
    ctx.beginPath(); ctx.ellipse(cx, yTop, r * cobP, r * K * cobP, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.ellipse(cx - r * 0.3, yTop - r * K * 0.25, r * 0.28, r * K * 0.18, -0.2, 0, Math.PI * 2); ctx.fill();
  }
}

function decoracao(ctx, cx, base, R, now) {
  if (!B.decT0) return;
  let ultimoPlim = B.ultimoPlim ?? 0;
  for (const d of B.decor) {
    const t = B.andares[d.i];
    if (!t.visivel) continue;
    const p = clamp((now - B.decT0 - d.i * 200 - d.atraso) / 600, 0, 1);
    if (p <= 0) continue;
    let yTop = base;
    for (let k = 0; k <= d.i; k++) yTop -= B.andares[k].h * R;
    const r = t.r * R, x = cx + Math.cos(d.ang) * r * d.u, y = yTop + Math.sin(d.ang) * r * K * d.u - Math.pow(1 - p, 2) * 500;
    if (p >= 1 && !d.pousou) { d.pousou = true; if (now - ultimoPlim > 60) { som.sfx.plim((Math.random() * 6) | 0); ultimoPlim = now; } }
    ctx.save(); ctx.translate(x, y);
    if (d.tipo === "granulado") { ctx.rotate(d.rot); ctx.fillStyle = d.cor; ctx.beginPath(); ctx.roundRect(-R * 0.022, -R * 0.007, R * 0.044, R * 0.014, R * 0.007); ctx.fill(); }
    else if (d.tipo === "confeitos") { ctx.fillStyle = d.cor; ctx.beginPath(); ctx.arc(0, 0, R * 0.022, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(-R * 0.007, -R * 0.007, R * 0.007, 0, Math.PI * 2); ctx.fill(); }
    else if (d.tipo === "estrelinhas") { ctx.rotate(d.rot); ctx.fillStyle = d.cor === "#ffffff" ? "#ffe066" : d.cor; ctx.font = `${Math.round(R * 0.07)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("★", 0, 0); }
    else { ctx.font = `${Math.round(R * 0.16)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText("🍓", 0, R * 0.02); }
    ctx.restore();
  }
  B.ultimoPlim = ultimoPlim;
}

function velas(ctx, cx, topo, R, now, vento) {
  if (!B.velT0) return;
  const r = topo.r, ordem = [...B.velas].sort((a, b) => a.z - b.z);   // as de trás primeiro
  ordem.forEach((v, k) => {
    const p = clamp((now - B.velT0 - k * 160) / 500, 0, 1);
    if (p <= 0) return;
    if (p >= 1 && !v.fincou) { v.fincou = true; som.sfx.plim(k); }
    const x = cx + v.x * r, y = topo.yTop + v.z * r * K - (1 - p) * 300;
    let ponta;
    if (v.digito !== undefined) {                     // vela de número
      const fs = R * 0.62;
      ctx.save();
      ctx.font = `900 ${fs}px "Arial Rounded MT Bold","Arial Black",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.lineWidth = fs * 0.08; ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.strokeText(v.digito, x, y);
      const gr = ctx.createLinearGradient(x - fs * 0.3, 0, x + fs * 0.3, 0);
      gr.addColorStop(0, shade(v.cor, -25)); gr.addColorStop(0.4, shade(v.cor, 25)); gr.addColorStop(1, shade(v.cor, -30));
      ctx.fillStyle = gr; ctx.fillText(v.digito, x, y);
      ctx.restore();
      ponta = { x, y: y - fs * 0.74 };
      ctx.strokeStyle = "#3b2a1a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ponta.x, ponta.y + 6); ctx.lineTo(ponta.x, ponta.y - 4); ctx.stroke();
    } else {                                           // velinha listrada
      const w = R * 0.05, hv = R * 0.34;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - hv, w, hv, w * 0.3); ctx.clip();
      ctx.fillStyle = v.cor; ctx.fillRect(x - w / 2, y - hv, w, hv);
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = w * 0.35;
      for (let s = -1; s < 6; s++) { ctx.beginPath(); ctx.moveTo(x - w, y - hv + s * w * 1.3); ctx.lineTo(x + w, y - hv + s * w * 1.3 + w * 1.2); ctx.stroke(); }
      ctx.restore();
      ponta = { x, y: y - hv };
      ctx.strokeStyle = "#3b2a1a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, ponta.y); ctx.lineTo(x, ponta.y - 6); ctx.stroke();
      ponta.y -= 6;
    }
    v.ponta = ponta;
    if (v.aceso) chama(ctx, ponta.x, ponta.y, R, now, vento, v);
  });
}

function chama(ctx, x, y, R, now, vento, v) {
  const f = 1 + Math.sin(now * 0.025 + v.x * 10) * 0.08 + (vento > 0 ? Math.random() * 0.35 * vento : 0);
  const h = R * 0.15 * f * (0.6 + 0.4 * v.vida), w = R * 0.05 * f;
  const lean = vento * R * 0.12 * (0.6 + Math.random() * 0.4);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(x + lean * 0.5, y - h * 0.5, 1, x + lean * 0.5, y - h * 0.5, R * 0.3);
  glow.addColorStop(0, "rgba(255,200,90,.45)"); glow.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + lean * 0.5, y - h * 0.5, R * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const gr = ctx.createRadialGradient(x + lean * 0.3, y - h * 0.3, 1, x + lean * 0.3, y - h * 0.4, h);
  gr.addColorStop(0, "#fffbe8"); gr.addColorStop(0.35, "#ffd65c"); gr.addColorStop(0.8, "#ff8a2b"); gr.addColorStop(1, "rgba(255,90,40,0)");
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - w, y - h * 0.25, x - w * 0.6 + lean * 0.6, y - h * 0.75, x + lean, y - h);
  ctx.bezierCurveTo(x + w * 0.6 + lean * 0.6, y - h * 0.75, x + w, y - h * 0.25, x, y);
  ctx.fill();
}

// apaga as velas conforme a força do sopro (cada vela resiste um pouco diferente)
export function soprar(forca, dt) {
  let apagou = 0;
  for (const v of B.velas) {
    if (!v.aceso) continue;
    v.vida -= forca * dt * 0.0016 / v.resist;
    if (v.vida <= 0) {
      v.aceso = false; apagou++;
      if (v.ponta) for (let k = 0; k < 14; k++) B.fumaca.push({ x: v.ponta.x, y: v.ponta.y, vx: rnd(-0.4, 0.4) + forca * 1.5, vy: rnd(-1.6, -0.6), vida: 90, r: rnd(3, 7) });
    }
  }
  if (apagou) som.sfx.sopro();
  return apagou;
}
export function faisca(x0, y0, x1, y1) { B.faiscas.push({ x0, y0, x1, y1, t0: performance.now() }); }
function fumacaEFaiscas(ctx) {
  for (let i = B.fumaca.length - 1; i >= 0; i--) {
    const f = B.fumaca[i];
    f.x += f.vx; f.y += f.vy; f.vx *= 0.98; f.r += 0.15; f.vida--;
    if (f.vida <= 0) { B.fumaca.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(220,220,235,${(f.vida / 90) * 0.35})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
  }
  const now = performance.now();
  for (let i = B.faiscas.length - 1; i >= 0; i--) {     // faísca voando da mão até a vela
    const s = B.faiscas[i], k = (now - s.t0) / 350;
    if (k > 1) { B.faiscas.splice(i, 1); continue; }
    const x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * 60;
    ctx.fillStyle = "#fff3b0"; ctx.shadowColor = "#ffb347"; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
}

function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v + (pct / 100) * 255), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
