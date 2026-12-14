// Bolo de aniversário: personalizar → montar com gestos → acender (estalo) → soprar (microfone) → festa → cartão.
// Tudo é desenhado no canvas (com a câmera ao fundo), então o vídeo gravado mostra exatamente o que você vê.
import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
import * as som from "./som.js";
import * as bolo from "./bolo.js";
import * as festa from "./festa.js";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const $ = s => document.querySelector(s);
const cv = $("#tela"), ctx = cv.getContext("2d");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const FONTE = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';
let W = 0, H = 0;
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize); resize();

// ---------- configuração (formulário ou link recebido) ----------
const PADRAO = { nome: "", chamado: "querida", idade: 7, velas: "velinhas", andares: 2, sabor: "chocolate", cobertura: "rosa", decoracao: "granulado", msg: "" };
const OPCOES = { chamado: ["querida", "querido", "nome"], velas: ["velinhas", "numero"], sabor: Object.keys(bolo.SABORES), cobertura: Object.keys(bolo.COBERTURAS), decoracao: bolo.DECORACOES };
function lerLink() {
  const p = new URLSearchParams(location.search);
  if (!p.has("n")) return null;
  const op = (k, v) => OPCOES[k].includes(v) ? v : PADRAO[k];
  return {
    nome: (p.get("n") || "").slice(0, 16), chamado: op("chamado", p.get("q")), idade: clamp(parseInt(p.get("i")) || 1, 1, 99),
    velas: op("velas", p.get("v")), andares: clamp(parseInt(p.get("a")) || 2, 1, 3), sabor: op("sabor", p.get("s")),
    cobertura: op("cobertura", p.get("c")), decoracao: op("decoracao", p.get("d")), msg: (p.get("m") || "").slice(0, 160),
  };
}
function linkDoBolo(c) {
  const p = new URLSearchParams({ n: c.nome, q: c.chamado, i: c.idade, v: c.velas, a: c.andares, s: c.sabor, c: c.cobertura, d: c.decoracao, m: c.msg });
  return `${location.origin}${location.pathname}?${p}`;
}
function lerFormulario() {
  const f = $("#config");
  return {
    nome: f.nome.value.trim().slice(0, 16), chamado: f.chamado.value, idade: clamp(parseInt(f.idade.value) || 1, 1, 99), velas: f.velas.value,
    andares: clamp(parseInt(f.andares.value) || 2, 1, 3), sabor: f.sabor.value, cobertura: f.cobertura.value, decoracao: f.decoracao.value, msg: f.msg.value.trim().slice(0, 160),
  };
}
function preencher(c) {
  const f = $("#config");
  for (const k of Object.keys(PADRAO)) if (f[k]) f[k].value = c[k];
}

// ---------- estado da história ----------
let cfg = { ...PADRAO }, fase = "config", feitos = new Set(), ocupado = false, presente = false;
let mensagem = null, festaT0 = 0, soproForca = 0, segurandoSopro = false;
function dizer(txt, ms = 0) { mensagem = { txt, t: performance.now(), ms }; }
const espera = ms => new Promise(r => setTimeout(r, ms));

function novoBolo(c) {
  cfg = c; feitos = new Set(); fase = "montar"; ocupado = false;
  bolo.novoBolo(c); festa.limpar();
  atualizarPassos();
  dizer(presente ? `🎂 um bolo especial pra ${c.nome || "você"}!` : "☝️ faça 1 dedo pra começar a montar");
}
const ACOES = {
  1: () => { bolo.soltarAndar(0); dizer("✌️ agora os outros andares!", 2500); },
  2: async () => { for (let i = 1; i < cfg.andares; i++) { bolo.soltarAndar(i); await espera(650); } if (!feitos.has(1)) bolo.soltarAndar(0); dizer("3 dedos: a cobertura!", 2500); },
  3: () => { bolo.cobrir(); dizer("4 dedos: a decoração!", 2500); },
  4: () => { bolo.decorar(); dizer("🤙 hang loose: as velas!", 2500); },
  5: () => { bolo.colocarVelas(); prepararAcender(); },
};
const DURACAO = { 1: 900, 2: 700, 3: 1700, 4: 1500, 5: 900 };
// faz o passo pedido e, se algum anterior faltou, faz ele antes (com uma pausinha entre cada)
async function passo(n) {
  if (ocupado || fase !== "montar") return;
  ocupado = true;
  for (let k = 1; k <= n; k++) {
    if (feitos.has(k)) continue;
    if (k === 2 && cfg.andares === 1) { feitos.add(2); continue; }
    feitos.add(k); atualizarPassos();
    await ACOES[k]();
    if (k < n) await espera(DURACAO[k]);
  }
  ocupado = false;
}
const montarTudo = () => passo(5);
async function prepararAcender() {
  await espera(900);
  fase = "acender"; atualizarPassos();
  dizer("🫰 estale os dedos pra acender cada vela");
  if (!som.temMic()) som.abrirMic().catch(() => dizer("sem microfone: segure o botão 🌬️ soprar (ou a tecla B)", 4000));
}
function acender(de) {
  if (fase !== "acender" && fase !== "soprar") return;
  const v = bolo.acenderProxima();
  if (!v) return;
  if (de && v.ponta) bolo.faisca(de.x, de.y, v.ponta.x, v.ponta.y);
  if (bolo.todasAcesas()) { fase = "soprar"; atualizarPassos(); dizer("✨ faça um pedido e sopre! 🌬️"); }
}
function comecarFesta() {
  fase = "festa"; festaT0 = performance.now(); atualizarPassos();
  som.sfx.festa();
  festa.F.bandeirasT0 = performance.now();
  festa.chuvaDeConfete(W, 200); festa.soltarBaloes(W, H, 16);
  setTimeout(() => { const t = som.tocarParabens(); if (t) festa.iniciarKaraoke(cfg.nome, cfg.chamado, t); }, 900);
  dizer("", 0);
}
function recomecar() { novoBolo(cfg); }

// ---------- barra de passos (botões pra quem não quiser usar gestos) ----------
const PASSOS = [["1", "☝️ base"], ["2", "✌️ andares"], ["3", "🍫 cobertura"], ["4", "✨ decoração"], ["5", "🕯️ velas"], ["acender", "🫰 acender"], ["soprar", "🌬️ soprar"]];
function atualizarPassos() {
  $("#passos").hidden = fase === "config";
  $("#passos").innerHTML = PASSOS.map(([k, t]) => {
    const feito = feitos.has(Number(k)) || (k === "acender" && ["soprar", "festa", "cartao"].includes(fase)) || (k === "soprar" && ["festa", "cartao"].includes(fase));
    const ativo = (k === "acender" && fase === "acender") || (k === "soprar" && fase === "soprar");
    return `<button data-p="${k}" class="${feito ? "feito" : ""} ${ativo ? "ativo" : ""}">${t}</button>`;
  }).join("") + (fase === "cartao" ? `<button data-p="denovo">🔁 acender de novo</button><button data-p="novo">🎂 outro bolo</button>` : "");
  $("#passos").querySelectorAll("button").forEach(b => {
    const k = b.dataset.p;
    if (k === "soprar") {
      b.onpointerdown = () => { segurandoSopro = true; }; b.onpointerup = b.onpointerleave = () => { segurandoSopro = false; };
    } else b.onclick = () => {
      if (/^\d$/.test(k)) passo(Number(k));
      else if (k === "acender") acender();
      else if (k === "denovo") { festa.limpar(); bolo.B.velas.forEach(v => { v.aceso = false; v.vida = 1; }); fase = "acender"; atualizarPassos(); dizer("🫰 estale os dedos pra acender de novo"); }
      else if (k === "novo") abrirConfig();
    };
  });
}

// ---------- mãos ----------
let det = null, lastVT = -1, maos = [];
const video = document.createElement("video");
video.playsInline = true; video.muted = true;
async function iniciarCamera() {
  const vision = await FilesetResolver.forVisionTasks(WASM);
  const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numHands: 2 });
  try { det = await HandLandmarker.createFromOptions(vision, opts("GPU")); } catch { det = await HandLandmarker.createFromOptions(vision, opts("CPU")); }
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }, audio: false });
  await video.play();
}
function lerMaos(now) {
  if (!det || video.readyState < 2) return [];
  if (video.currentTime !== lastVT) { lastVT = video.currentTime; maos = det.detectForVideo(video, now).landmarks ?? []; }
  return maos;
}
function classificar(h) {
  const w = h[0], size = dist(w, h[9]) || 0.1;
  const [i, m, r, p] = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, j]) => dist(h[t], w) > dist(h[j], w) * 1.1);
  const pol = dist(h[4], h[5]) / size > 0.6 && dist(h[4], h[9]) > dist(h[3], h[9]) * 1.1;
  if (!i && !m && !r && !p) return pol ? "joinha" : "punho";
  if (pol && p && !i && !m && !r) return "hangloose";
  if (i && p && !m && !r) return "rock";
  if (i && !m && !r && !p) return "1";
  if (i && m && !r && !p) return "2";
  if (i && m && r && !p) return "3";
  if (i && m && r && p && !pol) return "4";
  return null;
}
const GESTOS = {
  "1": ["☝️", "base do bolo", () => passo(1)], "2": ["✌️", "os andares", () => passo(2)], "3": ["3️⃣", "cobertura", () => passo(3)],
  "4": ["4️⃣", "decoração", () => passo(4)], hangloose: ["🤙", "velas", () => passo(5)], joinha: ["👍", "monta tudo sozinho", montarTudo],
  rock: ["🤘", "recomeçar (segura)", recomecar],
};
const gesto = { nome: null, desde: 0, feito: false, pend: null, pendDesde: 0 };
const estalo = [{}, {}];
function tela(p) {
  const vw = video.videoWidth || 16, vh = video.videoHeight || 9, s = Math.max(W / vw, H / vh);
  return { x: W - ((W - vw * s) / 2 + p.x * vw * s), y: (H - vh * s) / 2 + p.y * vh * s };
}
function controlarMaos(now) {
  const hs = lerMaos(now);
  if (hs.length && fase !== "config") {
    const g = classificar(hs[0]);
    if (g !== gesto.nome) {
      if (gesto.pend !== g) { gesto.pend = g; gesto.pendDesde = now; }
      if (now - gesto.pendDesde > 120) Object.assign(gesto, { nome: g, desde: now, feito: false });
    }
    const def = GESTOS[gesto.nome], hold = gesto.nome === "rock" ? 1000 : 500;
    const prog = def ? clamp((now - gesto.desde) / hold, 0, 1) : 0;
    if (def && prog >= 1 && !gesto.feito) { gesto.feito = true; def[2](); }
    $("#gesto").innerHTML = def ? `${def[0]} ${def[1]}<i style="width:${(gesto.feito ? 1 : prog) * 100}%"></i>` : "✋ faça um gesto · 🫰 estale pra acender";
  } else if (fase !== "config") $("#gesto").innerHTML = det ? "✋ mostre a mão pra câmera" : "";
  // estalo: polegar encosta no dedo do meio e solta rápido
  hs.forEach((h, k) => {
    const s = estalo[k] ?? (estalo[k] = {}), d = dist(h[4], h[12]) / (dist(h[0], h[9]) || 0.1);
    if (d < 0.32) { s.armado = true; s.t = now; }
    else if (s.armado && d > 0.6) { if (now - s.t < 280) acender(tela(h[12])); s.armado = false; }
  });
  // balões estouram com a ponta do indicador
  if (festa.F.baloes.length) festa.estourar(hs.map(h => tela(h[8])));
  return hs;
}

// ---------- sopro ----------
let ruidoFundo = 0.01, soprando = 0;
function lerSopro(dt) {
  if (fase !== "soprar") { soproForca = 0; return; }
  const m = som.lerMic();
  const limiar = Math.max(0.035, ruidoFundo * 3);
  const bruto = m.rms > limiar && m.grave > 0.35 && m.grave > m.agudo * 1.3;   // sopro: forte, grave e contínuo
  if (!bruto) ruidoFundo = ruidoFundo * 0.99 + m.rms * 0.01;
  soprando = bruto ? Math.min(1, soprando + 0.12) : Math.max(0, soprando - 0.15);
  const ativo = segurandoSopro || teclaB || soprando > 0.45;
  soproForca = ativo ? (segurandoSopro || teclaB ? 0.8 : clamp((m.rms - limiar) / 0.12, 0.25, 1)) : 0;
  if (ativo) { bolo.soprar(soproForca, dt); if (!bolo.algumaAcesa()) comecarFesta(); }
}

// ---------- desenho ----------
let camNoFundo = true;
function fundo(now) {
  if (camNoFundo && video.readyState >= 2) {
    const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh);
    ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(video, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s); ctx.restore();
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
    g.addColorStop(0, "rgba(40,10,30,0)"); g.addColorStop(1, "rgba(40,10,30,.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffd9e6"); g.addColorStop(1, "#ffe9d2");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {                    // bolinhas desfocadas de festa
      const x = (Math.sin(i * 9.1) * 0.5 + 0.5) * W, y = (Math.cos(i * 5.3) * 0.5 + 0.5) * H * 0.7 + Math.sin(now * 0.0005 + i) * 10;
      ctx.fillStyle = `hsla(${i * 40},90%,85%,.45)`; ctx.beginPath(); ctx.arc(x, y, 30 + (i % 4) * 18, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (fase === "soprar" || (fase === "acender" && bolo.algumaAcesa())) {   // luz quentinha das velas
    const n = bolo.B.velas.filter(v => v.aceso).length;
    ctx.fillStyle = `rgba(255,170,80,${0.04 * n})`; ctx.fillRect(0, 0, W, H);
  }
}
function texto(txt, y, tam, cor = "#fff") {
  ctx.save(); ctx.font = `bold ${tam}px ${FONTE}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = tam * 0.18; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(80,20,60,.7)"; ctx.strokeText(txt, W / 2, y);
  ctx.fillStyle = cor; ctx.fillText(txt, W / 2, y); ctx.restore();
}
let ultimo = 0;
function loop(now) {
  const dt = Math.min(60, now - (ultimo || now)); ultimo = now;
  const hs = controlarMaos(now);
  lerSopro(dt);
  fundo(now);
  if (bolo.B && fase !== "config") {
    const R = Math.min(W * 0.2, H * 0.21);
    bolo.desenhar(ctx, { cx: W / 2, base: H * 0.87, R }, now, soproForca);
  }
  for (const h of hs) {                               // pontinho brilhante na ponta do indicador
    const p = tela(h[8]);
    ctx.fillStyle = "rgba(255,240,200,.9)"; ctx.shadowColor = "#ffcc66"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  festa.desenhar(ctx, W, H, now);
  if (fase === "festa") {
    const acabou = festa.desenharKaraoke(ctx, W, H, now);
    if (!festa.F.karaoke) texto(`PARABÉNS${cfg.nome ? ", " + cfg.nome.toUpperCase() : ""}!`, H * 0.17, Math.round(Math.min(W, H) * 0.075), "#ffe08a");
    if (acabou || now - festaT0 > 20000) {
      fase = "cartao"; atualizarPassos();
      festa.abrirCartao(cfg.nome, cfg.idade, cfg.msg, cfg.chamado); festa.soltarBaloes(W, H, 8);
    }
  }
  festa.desenharCartao(ctx, W, H, now);
  if (mensagem?.txt && fase !== "festa" && fase !== "cartao") {
    const k = mensagem.ms ? (now - mensagem.t) / mensagem.ms : 0;
    if (k < 1) texto(mensagem.txt, H * 0.1, Math.round(Math.min(W, H) * 0.045));
  }
  if (fase === "soprar" && som.temMic()) {             // medidor do sopro
    const m = som.lerMic(), w = 180;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.roundRect(20, H - 60, w, 12, 6); ctx.fill();
    ctx.fillStyle = soproForca > 0 ? "#8fd3ff" : "#ffffff"; ctx.beginPath(); ctx.roundRect(20, H - 60, w * clamp(m.rms / 0.25, 0, 1), 12, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `13px ${FONTE}`; ctx.textAlign = "left"; ctx.fillText(soproForca > 0 ? "🌬️ soprando!" : "🎤 sopre no microfone", 20, H - 70);
  }
  requestAnimationFrame(loop);
}

// ---------- gravação ----------
let gravacao = null, gravT0 = 0, gravTimer = 0;
async function alternarGravacao() {
  if (!gravacao) {
    try { gravacao = som.gravar(cv); } catch (e) { console.error(e); return toast("seu navegador não consegue gravar a tela 😢"); }
    gravT0 = Date.now();
    $("#btnGravar").classList.add("on");
    gravTimer = setInterval(() => { const s = Math.floor((Date.now() - gravT0) / 1000); $("#btnGravar").textContent = `⏹ parar · ${String(s / 60 | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 250);
  } else {
    clearInterval(gravTimer);
    const { url, ext } = await gravacao.parar();
    gravacao = null;
    $("#btnGravar").classList.remove("on"); $("#btnGravar").textContent = "⏺ gravar";
    $("#video video").src = url;
    $("#video a").href = url; $("#video a").download = `parabens${cfg.nome ? "-" + cfg.nome.toLowerCase().replace(/[^a-z0-9]+/gi, "-") : ""}.${ext}`;
    $("#video").hidden = false;
  }
}
function toast(t) { $("#toast").textContent = t; $("#toast").style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => $("#toast").style.opacity = 0, 2400); }

// ---------- telas ----------
function abrirConfig() {
  fase = "config"; festa.limpar(); atualizarPassos();
  preencher(cfg); $("#config").hidden = false; $("#gesto").innerHTML = "";
}
$("#config").onsubmit = e => {
  e.preventDefault();
  presente = false;
  $("#config").hidden = true;
  novoBolo(lerFormulario());
};
$("#copiar").onclick = async () => {
  const url = linkDoBolo(lerFormulario());
  try { await navigator.clipboard.writeText(url); toast("🔗 link copiado! é só mandar pra aniversariante"); }
  catch { prompt("copie o link:", url); }
};
$("#btnGravar").onclick = alternarGravacao;
$("#btnCam").onclick = () => { camNoFundo = !camNoFundo; $("#btnCam").textContent = camNoFundo ? "📷 câmera no fundo" : "🎀 fundo de festa"; };
$("#btnEditar").onclick = abrirConfig;
$("#video button").onclick = () => { $("#video").hidden = true; };
let teclaB = false;
addEventListener("keydown", e => {
  if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || e.repeat) return;
  const k = e.key.toLowerCase();
  if (/^[1-5]$/.test(k)) passo(Number(k));
  if (k === " ") { e.preventDefault(); acender(); }
  if (k === "b") teclaB = true;
  if (k === "m") montarTudo();
});
addEventListener("keyup", e => { if (e.key.toLowerCase() === "b") teclaB = false; });
cv.addEventListener("pointerdown", e => {          // clicar numa vela também acende; clicar num balão estoura
  if (festa.F.baloes.length) festa.estourar([{ x: e.clientX, y: e.clientY }]);
  if (fase === "acender" || fase === "soprar") {
    const v = bolo.B.velas.find(v => !v.aceso && v.ponta && Math.hypot(v.ponta.x - e.clientX, v.ponta.y - e.clientY) < 60);
    if (v) acender();
  }
});

$("#inicio button").onclick = async () => {
  som.iniciarSom();
  $("#inicio button").disabled = true;
  $("#inicio .msg").textContent = "abrindo a câmera…";
  try { await iniciarCamera(); } catch (e) { console.error(e); camNoFundo = false; $("#btnCam").textContent = "🎀 fundo de festa"; toast("sem câmera: dá pra usar os botões e o teclado"); }
  $("#inicio").remove();
  $("#topo").hidden = false;
  const doLink = lerLink();
  if (doLink) { presente = true; novoBolo(doLink); setTimeout(montarTudo, 1800); }
  else abrirConfig();
};
// quem recebe um link já vê o nome na tela de abertura
const doLink = lerLink();
if (doLink?.nome) { $("#inicio h1").textContent = doLink.nome; $("#inicio .sub").textContent = "alguém preparou um bolo especial pra você!"; }
preencher(PADRAO);
requestAnimationFrame(loop);
