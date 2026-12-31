/**
 * Darbar Dual — Royal Burn & Shatter Intro (v4.1 Production)
 * Drop-in script for GitHub Pages wedding site.
 *
 * Customize text, timing, fire palette, and shard count inside SCROLL_CONFIG below.
 * Replay anytime in browser console: window.replayRoyalScroll()
 * Force replay even if showOncePerSession is true: append ?scroll=1 to your URL.
 */
(function () {
  "use strict";

  const SCROLL_CONFIG = {
    // ── Proclamation Copy (edit freely) ─────────────────────────────
    eyebrow: "BY ROYAL DECREE",
    title: "The Royal Union",
    message:
      "Two worlds, one timeless promise.\nFrom the sacred artistry of Mithila to the golden shores of Karwar, we joyfully invite you to celebrate the beginning of forever.",
    coupleNames: "Kundendu & Poorva",
    heritageLine: "Maithili (Begusarai)  ×  Konkani (Karwar)",
    datesLine: "ENGAGEMENT · 11 FEB 2027   |   MARRIAGE · 17 MAY 2027",

    // ── Locked Royal Pacing (milliseconds) ──────────────────────────
    holdMs: 3800,       // Reading hold (touch/hover pauses; zero pre-burn circle)
    burnMs: 3400,       // WebGL parchment burn duration
    doorDelayMs: 240,   // Doors begin parting right as ignition spreads
    doorMs: 2550,       // Weighted GPU-composited Darbar Dual roll duration

    // ── Visuals & Behavior ──────────────────────────────────────────
    preset: "gold",             // "gold" | "natural" | "sindoor"
    shardCount: 95,             // Visible torn parchment pieces (14–42px)
    showOncePerSession: false,  // true = play once per browser tab/session
    showSkipButton: true,       // Subtle bottom-right Skip pill
    respectReducedMotion: true, // Graceful fade for reduced-motion devices
    soundEnabled: false         // Optional Web Audio rustle/chime toggle button
  };

  const PRESETS = {
    gold: {
      emberCore: [1.0, 0.96, 0.72],
      emberMid: [0.98, 0.64, 0.15],
      emberLow: [0.58, 0.14, 0.05],
      smokeTint: [0.14, 0.09, 0.16],
      sparkColors: ["#fff6c2", "#ffcf63", "#f08c2b", "#d9571e"],
      mistColors: ["rgba(28,18,34,0.34)", "rgba(52,30,42,0.28)", "rgba(86,58,42,0.18)"]
    },
    natural: {
      emberCore: [1.0, 0.95, 0.78],
      emberMid: [1.0, 0.44, 0.07],
      emberLow: [0.52, 0.08, 0.02],
      smokeTint: [0.12, 0.09, 0.08],
      sparkColors: ["#fff4d1", "#ffb048", "#f2611b", "#b82d0c"],
      mistColors: ["rgba(26,20,18,0.36)", "rgba(58,42,34,0.28)", "rgba(92,70,58,0.16)"]
    },
    sindoor: {
      emberCore: [1.0, 0.89, 0.74],
      emberMid: [0.96, 0.25, 0.12],
      emberLow: [0.48, 0.05, 0.12],
      smokeTint: [0.18, 0.06, 0.14],
      sparkColors: ["#ffe8c2", "#ff7f52", "#e33329", "#9e1432"],
      mistColors: ["rgba(38,14,28,0.36)", "rgba(74,20,38,0.28)", "rgba(110,48,46,0.16)"]
    }
  };

  const SESSION_KEY = "royal_union_scroll_seen_v4";
  const BLEED = 36;
  const MAX_DT = 0.04;

  let activeController = null;

  // ── Utility Math ───────────────────────────────────────────────────
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  function mix(a, b, t) {
    return a + (b - a) * t;
  }
  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function easeBurn(t) {
    return t * (0.72 + 0.28 * t);
  }
  function fract(x) {
    return x - Math.floor(x);
  }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function smin(a, b, k) {
    const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
    return mix(b, a, h) - k * h * (1 - h);
  }

  // Exact JS twin of GLSL hash21 / vnoise / fbm / burnField
  function hash21(px, py) {
    let x = fract(px * 123.34);
    let y = fract(py * 456.21);
    const d = x * (x + 45.32) + y * (y + 45.32);
    x += d;
    y += d;
    return fract(x * y);
  }
  function vnoise(px, py) {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash21(ix, iy);
    const b = hash21(ix + 1, iy);
    const c = hash21(ix, iy + 1);
    const d = hash21(ix + 1, iy + 1);
    return mix(mix(a, b, ux), mix(c, d, ux), uy);
  }
  function fbm(px, py) {
    let val = 0;
    let amp = 0.5;
    let x = px;
    let y = py;
    for (let i = 0; i < 5; i++) {
      val += amp * vnoise(x, y);
      const nx = 1.6 * x - 1.2 * y + 13.7;
      const ny = 1.2 * x + 1.6 * y + 7.1;
      x = nx;
      y = ny;
      amp *= 0.5;
    }
    return val;
  }
  function jsBurnField(u, v, aspect) {
    const px = (u - 0.5) * aspect;
    const py = v - 0.5;
    const d1 = Math.hypot(px, py - 0.01);
    const d2 = Math.hypot(px + 0.13 * aspect, py + 0.06) + 0.08;
    const d3 = Math.hypot(px - 0.12 * aspect, py - 0.07) + 0.10;
    const d = smin(d1, smin(d2, d3, 0.15), 0.17);
    const nx = px * 3.4;
    const ny = py * 3.0;
    const wx = fbm(nx + 1.7, ny + 9.2);
    const wy = fbm(nx + 8.3, ny + 2.8);
    const n = fbm(nx + 0.65 * wx, ny + 0.65 * wy);
    return d + n * 0.26;
  }

  // ── Optional Fonts ─────────────────────────────────────────────────
  function ensureFonts() {
    if (!document.getElementById("rs-royal-fonts")) {
      const link = document.createElement("link");
      link.id = "rs-royal-fonts";
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500&family=Great+Vibes&display=swap";
      document.head.appendChild(link);
    }
    const fontLoads = [];
    if (document.fonts && document.fonts.ready) {
      fontLoads.push(document.fonts.ready);
      if (document.fonts.load) {
        fontLoads.push(document.fonts.load('400 36px "Great Vibes"').catch(function () {}));
        fontLoads.push(document.fonts.load('700 28px "Cinzel"').catch(function () {}));
      }
    }
    const ready = fontLoads.length ? Promise.all(fontLoads) : Promise.resolve();
    return Promise.race([
      ready,
      new Promise(function (resolve) {
        setTimeout(resolve, 900);
      })
    ]);
  }

  // ── Cultural Gold Linework SVGs (Maithili Kohbar × Konkani Zari) ──
  function makeDoorPatternUri(side) {
    const svgLeft =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="460" viewBox="0 0 320 460" fill="none">' +
      '<g stroke="#d7b164" stroke-opacity="0.23" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="14" y="14" width="292" height="432" rx="4" stroke-opacity="0.16"/>' +
      '<rect x="22" y="22" width="276" height="416" rx="2" stroke-opacity="0.11" stroke-dasharray="4 4"/>' +
      // Mithila double lotus medallion
      '<g transform="translate(160 150)">' +
      '<circle r="48" stroke-opacity="0.19"/>' +
      '<circle r="34" stroke-opacity="0.15"/>' +
      '<path d="M0-56 C14-34 14-14 0 0 C-14-14 -14-34 0-56Z"/>' +
      '<path d="M0 56 C14 34 14 14 0 0 C-14 14 -14 34 0 56Z"/>' +
      '<path d="M-56 0 C-34 14 -14 14 0 0 C-14-14 -34-14 -56 0Z"/>' +
      '<path d="M56 0 C34 14 14 14 0 0 C14-14 34-14 56 0Z"/>' +
      '<path d="M-38-38 C-16-30 -6-18 0 0 C-18-6 -30-16 -38-38Z"/>' +
      '<path d="M38-38 C16-30 6-18 0 0 C18-6 30-16 38-38Z"/>' +
      '<path d="M-38 38 C-16 30 -6 18 0 0 C-18 6 -30 16 -38 38Z"/>' +
      '<path d="M38 38 C16 30 6 18 0 0 C18 6 30 16 38 38Z"/>' +
      '<circle r="8" fill="#d7b164" fill-opacity="0.14"/>' +
      '</g>' +
      // Twin Kohbar fish motifs
      '<g transform="translate(160 286)">' +
      '<path d="M-24 0 C-44-22 -78-22 -96 0 C-78 22 -44 22 -24 0Z"/>' +
      '<path d="M-96 0 L-112-12 L-108 0 L-112 12 Z"/>' +
      '<circle cx="-42" cy="-3" r="2.2" fill="#d7b164" fill-opacity="0.28"/>' +
      '<path d="M-60-13 C-66-4 -66 4 -60 13 M-72-10 C-77-3 -77 3 -72 10"/>' +
      '<path d="M24 0 C44-22 78-22 96 0 C78 22 44 22 24 0Z"/>' +
      '<path d="M96 0 L112-12 L108 0 L112 12 Z"/>' +
      '<circle cx="42" cy="-3" r="2.2" fill="#d7b164" fill-opacity="0.28"/>' +
      '<path d="M60-13 C66-4 66 4 60 13 M72-10 C77-3 77 3 72 10"/>' +
      '<path d="M0-24 L0 24 M-8 0 L8 0" stroke-opacity="0.18"/>' +
      '</g>' +
      // Sunburst & crescent motifs
      '<path d="M126 376 C142 356 178 356 194 376 M140 392 C152 380 168 380 180 392"/>' +
      '<circle cx="160" cy="346" r="10"/>' +
      '<path d="M160 328 L160 332 M146 336 L149 339 M174 336 L171 339 M142 348 L146 348 M178 348 L174 348"/>' +
      // Corner Kohbar bamboo vines
      '<path d="M36 68 Q72 68 72 36 M284 68 Q248 68 248 36 M36 392 Q72 392 72 424 M284 392 Q248 392 248 424"/>' +
      '<path d="M60 46 Q46 52 50 64 M260 46 Q274 52 270 64 M60 414 Q46 408 50 396 M260 414 Q274 408 270 396"/>' +
      '</g></svg>';

    const svgRight =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="460" viewBox="0 0 320 460" fill="none">' +
      '<g stroke="#d7b164" stroke-opacity="0.23" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="14" y="14" width="292" height="432" rx="4" stroke-opacity="0.16"/>' +
      '<rect x="22" y="22" width="276" height="416" rx="2" stroke-opacity="0.11" stroke-dasharray="4 4"/>' +
      // Coastal palm canopy crest
      '<g transform="translate(160 128)">' +
      '<path d="M0 78 Q-8 24 0-12"/>' +
      '<path d="M0-12 Q-42-38 -76-10"/>' +
      '<path d="M0-12 Q-52-14 -72 24"/>' +
      '<path d="M0-12 Q42-38 76-10"/>' +
      '<path d="M0-12 Q52-14 72 24"/>' +
      '<path d="M0-12 Q-18-56 0-62 Q18-56 0-12"/>' +
      '<circle cx="-8" cy="-4" r="3.5" fill="#d7b164" fill-opacity="0.16"/>' +
      '<circle cx="8" cy="-4" r="3.5" fill="#d7b164" fill-opacity="0.16"/>' +
      '<circle cx="0" cy="3" r="3.5" fill="#d7b164" fill-opacity="0.16"/>' +
      '</g>' +
      // Curling Arabian Sea zari waves
      '<g transform="translate(0 250)">' +
      '<path d="M28 24 C66-4 94 42 132 16 C168-10 198 38 236 14 C258 0 278 6 292 18"/>' +
      '<path d="M28 52 C66 24 94 70 132 44 C168 18 198 66 236 42 C258 28 278 34 292 46"/>' +
      '<path d="M28 80 C66 52 94 98 132 72 C168 46 198 94 236 70 C258 56 278 62 292 74"/>' +
      '<path d="M62 24 Q72 8 86 16 M160 18 Q170 2 184 10 M242 42 Q252 26 266 34" stroke-opacity="0.17"/>' +
      '</g>' +
      // Coastal Konkani shell / lotus zari arch
      '<g transform="translate(160 378)">' +
      '<path d="M-38 14 C-38-18 38-18 38 14 Z"/>' +
      '<path d="M0-10 L0 14 M-18-4 L-12 14 M18-4 L12 14 M-30 4 L-24 14 M30 4 L24 14"/>' +
      '<circle cy="-24" r="4" fill="#d7b164" fill-opacity="0.22"/>' +
      '</g>' +
      // Scalloped zari corner brackets
      '<path d="M36 68 Q72 68 72 36 M284 68 Q248 68 248 36 M36 392 Q72 392 72 424 M284 392 Q248 392 248 424"/>' +
      '<circle cx="48" cy="48" r="3" fill="#d7b164" fill-opacity="0.18"/>' +
      '<circle cx="272" cy="48" r="3" fill="#d7b164" fill-opacity="0.18"/>' +
      '<circle cx="48" cy="412" r="3" fill="#d7b164" fill-opacity="0.18"/>' +
      '<circle cx="272" cy="412" r="3" fill="#d7b164" fill-opacity="0.18"/>' +
      '</g></svg>';

    return (
      'url("data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(side === "left" ? svgLeft : svgRight) +
      '")'
    );
  }

  // ── Styles ─────────────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById("royal-scroll-styles")) return;
    const style = document.createElement("style");
    style.id = "royal-scroll-styles";
    style.textContent = [
      "#rs-overlay{position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;font-family:'Cormorant Garamond',Georgia,serif;background:transparent;}",
      ".rs-door{position:absolute;top:0;bottom:0;will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translate3d(0,0,0);box-shadow:0 0 60px rgba(0,0,0,0.68);overflow:visible;}",
      ".rs-door-left{left:0;width:calc(50% + 2px);background:radial-gradient(ellipse at 25% 30%,#4e1020 0%,#300712 58%,#1d0309 100%);}",
      ".rs-door-right{right:0;width:calc(50% + 2px);background:radial-gradient(ellipse at 75% 30%,#4e1020 0%,#300712 58%,#1d0309 100%);}",
      ".rs-door-pattern{position:absolute;inset:0;background-repeat:repeat;background-size:260px 374px;background-position:center;pointer-events:none;opacity:0.95;}",
      ".rs-door-left .rs-door-pattern{border-right:1px solid rgba(215,177,100,0.28);box-shadow:inset -22px 0 38px rgba(0,0,0,0.45);}",
      ".rs-door-right .rs-door-pattern{border-left:1px solid rgba(215,177,100,0.28);box-shadow:inset 22px 0 38px rgba(0,0,0,0.45);}",
      ".rs-door-seam-glow{position:absolute;top:0;bottom:0;width:36px;pointer-events:none;}",
      ".rs-door-left .rs-door-seam-glow{right:0;background:linear-gradient(90deg,transparent,rgba(215,177,100,0.16));}",
      ".rs-door-right .rs-door-seam-glow{left:0;background:linear-gradient(270deg,transparent,rgba(215,177,100,0.16));}",
      // Vertical fluted antique-gold scroll rollers moving WITH each door
      ".rs-roller{position:absolute;top:-12px;bottom:-12px;width:20px;border-radius:10px;background:linear-gradient(90deg,#3d2509 0%,#a97d31 24%,#f3d796 46%,#c7983d 68%,#331d07 100%);box-shadow:0 0 22px rgba(0,0,0,0.72),inset 0 0 4px rgba(255,244,204,0.45);overflow:hidden;opacity:0;transition:opacity 0.25s ease;}",
      ".rs-roller.rs-roller-on{opacity:1;}",
      ".rs-door-left .rs-roller{right:-10px;}",
      ".rs-door-right .rs-roller{left:-10px;}",
      ".rs-roller-flute{position:absolute;left:0;right:0;top:-70%;height:240%;will-change:transform;background:repeating-linear-gradient(128deg,rgba(45,24,6,0.26) 0px,rgba(45,24,6,0.26) 6px,rgba(255,242,196,0.2) 6px,rgba(255,242,196,0.2) 12px);}",
      ".rs-finial{position:absolute;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fae6b1 0%,#c7973c 48%,#4a2c0c 100%);box-shadow:0 4px 12px rgba(0,0,0,0.65);pointer-events:none;opacity:0;transition:opacity 0.25s ease;}",
      ".rs-finial.rs-roller-on{opacity:1;}",
      ".rs-door-left .rs-finial{right:-14px;}",
      ".rs-door-right .rs-finial{left:-14px;}",
      ".rs-finial-top{top:6px;}",
      ".rs-finial-bot{bottom:6px;}",
      // Dead-center WebGL card stage + full-screen particle canvas
      ".rs-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;}",
      "#rs-gl-canvas{display:block;pointer-events:auto;will-change:transform,opacity;cursor:default;}",
      "#rs-fx-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}",
      // Minimal controls
      ".rs-ui-btn{position:absolute;bottom:20px;z-index:10;background:rgba(28,8,14,0.68);color:#eed49a;border:1px solid rgba(215,177,100,0.42);border-radius:999px;padding:7px 15px;font-family:'Cinzel',Georgia,serif;font-size:10.5px;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background 0.2s ease,opacity 0.35s ease;}",
      ".rs-ui-btn:hover{background:rgba(58,15,26,0.88);}",
      "#rs-skip-btn{right:20px;}",
      "#rs-mute-btn{left:20px;}",
      "@media (max-width:480px){.rs-roller{width:14px;}.rs-door-left .rs-roller{right:-7px;}.rs-door-right .rs-roller{left:-7px;}.rs-finial{width:20px;height:20px;}.rs-door-left .rs-finial{right:-10px;}.rs-door-right .rs-finial{left:-10px;}.rs-ui-btn{bottom:16px;font-size:10px;padding:6px 13px;}#rs-skip-btn{right:14px;}#rs-mute-btn{left:14px;}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  // ── Optional Synthesized Ambient Audio ─────────────────────────────
  function createAudioEngine(enabled) {
    let ctx = null;
    let muted = !enabled;
    function unlock() {
      if (muted || ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
        if (ctx.state === "suspended") ctx.resume();
      } catch (_) {
        ctx = null;
      }
    }
    function playChime() {
      if (muted || !ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.028, now + i * 0.08 + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 1.9);
      });
    }
    function playBurnSwell(durationSec) {
      if (muted || !ctx) return;
      const len = Math.floor(ctx.sampleRate * Math.min(durationSec, 3.2));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.012 ? 0.9 : 0.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(620, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + durationSec * 0.6);
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }
    return {
      unlock: unlock,
      playChime: playChime,
      playBurnSwell: playBurnSwell,
      toggleMute: function () {
        muted = !muted;
        if (!muted) unlock();
        return muted;
      },
      isMuted: function () {
        return muted;
      },
      destroy: function () {
        if (ctx) {
          try { ctx.close(); } catch (_) {}
          ctx = null;
        }
      }
    };
  }

  // ── Bake Crisp Ivory Proclamation Card (Content-Fitted Height!) ────
  function wrapParagraphs(ctx, text, maxWidth) {
    const lines = [];
    const paras = String(text || "").split("\n");
    for (let p = 0; p < paras.length; p++) {
      const words = paras[p].trim().split(/\s+/);
      let line = "";
      for (let w = 0; w < words.length; w++) {
        const test = line ? line + " " + words[w] : words[w];
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = words[w];
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  // Fit single-line canvas text cleanly within maxWidth
  function fitFontSize(ctx, text, fontTemplate, startPx, minPx, maxWidth) {
    let px = startPx;
    while (px > minPx) {
      ctx.font = fontTemplate.replace("{px}", String(px));
      if (ctx.measureText(text).width <= maxWidth) break;
      px -= 0.5;
    }
    return px;
  }

  function bakeCardCanvas(cardW, maxCardH, dpr) {
    const s = Math.min(1, cardW / 440);
    const textMaxW = cardW - Math.round(58 * s);

    // 1. Measure exact typography flow first so cardH hugs content cleanly
    //    with balanced proportions (no giant blank void after Couple Names!)
    const mCanvas = document.createElement("canvas");
    const mCtx = mCanvas.getContext("2d");

    const topPad = Math.round(36 * s);
    const gapCrestToEyebrow = Math.round(22 * s);
    const gapEyebrowToTitle = Math.round(26 * s);
    const gapTitleToDiv = Math.round(20 * s);
    const gapDivToBody = Math.round(24 * s);

    const titleFont = fitFontSize(
      mCtx,
      SCROLL_CONFIG.title,
      "700 {px}px 'Cinzel', Georgia, serif",
      Math.round(29 * s),
      Math.round(20 * s),
      textMaxW
    );

    const bodyFont = Math.max(14, Math.round(16.5 * s));
    const lineH = Math.round(bodyFont * 1.4);
    mCtx.font = "italic 500 " + bodyFont + "px 'Cormorant Garamond', Georgia, serif";
    const bodyLines = wrapParagraphs(mCtx, SCROLL_CONFIG.message, textMaxW);

    const nameFont = fitFontSize(
      mCtx,
      SCROLL_CONFIG.coupleNames,
      "400 {px}px 'Great Vibes', 'Cormorant Garamond', cursive",
      Math.round(42 * s),
      Math.round(26 * s),
      textMaxW
    );

    const heritageFont = fitFontSize(
      mCtx,
      SCROLL_CONFIG.heritageLine,
      "600 {px}px 'Cormorant Garamond', Georgia, serif",
      Math.round(13.5 * s),
      Math.round(11 * s),
      textMaxW
    );

    const datesFont = fitFontSize(
      mCtx,
      SCROLL_CONFIG.datesLine,
      "600 {px}px 'Cinzel', Georgia, serif",
      Math.round(10 * s),
      7.5,
      textMaxW
    );

    // Balanced vertical rhythm from top to bottom
    const yCrest = topPad;
    const yEyebrow = yCrest + gapCrestToEyebrow;
    const yTitle = yEyebrow + gapEyebrowToTitle;
    const yDiv = yTitle + gapTitleToDiv;
    const yBodyStart = yDiv + gapDivToBody;
    const yBodyEnd = yBodyStart + Math.max(0, bodyLines.length - 1) * lineH;
    const yNames = yBodyEnd + Math.round(38 * s);
    const yFooterRule = yNames + Math.round(30 * s);
    const yHeritage = yFooterRule + Math.round(18 * s);
    const yDates = yHeritage + Math.round(20 * s);
    const bottomPad = Math.round(28 * s);

    const naturalH = yDates + bottomPad;
    const cardH = Math.min(naturalH, maxCardH);
    const vScale = cardH < naturalH ? cardH / naturalH : 1;

    const canvasW = cardW + BLEED * 2;
    const canvasH = cardH + BLEED * 2;
    const c = document.createElement("canvas");
    c.width = Math.round(canvasW * dpr);
    c.height = Math.round(canvasH * dpr);
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);

    const x = BLEED;
    const y = BLEED;
    const r = 10;

    function roundRectPath(rx, ry, rw, rh, rad) {
      ctx.beginPath();
      ctx.moveTo(rx + rad, ry);
      ctx.lineTo(rx + rw - rad, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
      ctx.lineTo(rx + rw, ry + rh - rad);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
      ctx.lineTo(rx + rad, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
      ctx.lineTo(rx, ry + rad);
      ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
      ctx.closePath();
    }

    // Soft outer royal drop shadow baked inside bleed padding
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.62)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRectPath(x, y, cardW, cardH, r);
    ctx.fillStyle = "#f7efdd";
    ctx.fill();
    ctx.restore();

    // Rich ivory parchment gradient clipped cleanly to card shape
    ctx.save();
    roundRectPath(x, y, cardW, cardH, r);
    ctx.clip();

    const bg = ctx.createRadialGradient(
      x + cardW * 0.5,
      y + cardH * 0.36,
      cardW * 0.08,
      x + cardW * 0.5,
      y + cardH * 0.5,
      cardW * 0.78
    );
    bg.addColorStop(0, "#fcf6e8");
    bg.addColorStop(0.55, "#f3e6cb");
    bg.addColorStop(1, "#e1caa0");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, cardW, cardH);

    // Subtle organic parchment fiber specks
    for (let i = 0; i < 420; i++) {
      const fx = x + ((i * 73.13) % cardW);
      const fy = y + ((i * 197.77 + Math.sin(i) * 19) % cardH);
      ctx.fillStyle = i % 2 === 0 ? "rgba(138,104,52,0.032)" : "rgba(255,252,240,0.09)";
      ctx.fillRect(fx, fy, (i % 3) + 1, 1);
    }

    // Soft aged inner vignette (baked ONCE so zero swap shift!)
    const vig = ctx.createRadialGradient(
      x + cardW * 0.5,
      y + cardH * 0.5,
      cardW * 0.25,
      x + cardW * 0.5,
      y + cardH * 0.5,
      cardW * 0.72
    );
    vig.addColorStop(0, "rgba(120,82,36,0)");
    vig.addColorStop(1, "rgba(92,58,24,0.16)");
    ctx.fillStyle = vig;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.restore();

    // Double antique-gold filigree border
    ctx.save();
    roundRectPath(x + 1, y + 1, cardW - 2, cardH - 2, r);
    ctx.strokeStyle = "#b08432";
    ctx.lineWidth = 2;
    ctx.stroke();

    roundRectPath(x + 9, y + 9, cardW - 18, cardH - 18, Math.max(4, r - 4));
    ctx.strokeStyle = "rgba(154,112,38,0.62)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Corner ornamental brackets
    const bLen = Math.round(18 * s);
    const pad = 16;
    ctx.strokeStyle = "#8f611d";
    ctx.lineWidth = 1.4;
    [
      [x + pad, y + pad, 1, 1],
      [x + cardW - pad, y + pad, -1, 1],
      [x + pad, y + cardH - pad, 1, -1],
      [x + cardW - pad, y + cardH - pad, -1, -1]
    ].forEach(function (pt) {
      const cx = pt[0], cy = pt[1], dx = pt[2], dy = pt[3];
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * bLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * bLen, cy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + dx * 6, cy + dy * 6, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#9b6d24";
      ctx.fill();
    });
    ctx.restore();

    // Render Typography Using Exact Balanced Coordinates
    const centerX = x + cardW * 0.5;
    const py = function (offset) {
      return y + Math.round(offset * vScale);
    };

    // Small lotus/crown crest
    ctx.save();
    ctx.translate(centerX, py(yCrest));
    ctx.fillStyle = "#9a6c22";
    ctx.beginPath();
    ctx.moveTo(0, -11 * s);
    ctx.quadraticCurveTo(6 * s, -3 * s, 0, 5 * s);
    ctx.quadraticCurveTo(-6 * s, -3 * s, 0, -11 * s);
    ctx.moveTo(-14 * s, -4 * s);
    ctx.quadraticCurveTo(-6 * s, -2 * s, -2 * s, 5 * s);
    ctx.quadraticCurveTo(-11 * s, 4 * s, -14 * s, -4 * s);
    ctx.moveTo(14 * s, -4 * s);
    ctx.quadraticCurveTo(6 * s, -2 * s, 2 * s, 5 * s);
    ctx.quadraticCurveTo(11 * s, 4 * s, 14 * s, -4 * s);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Eyebrow
    ctx.fillStyle = "#7a4d19";
    ctx.font = "600 " + Math.max(9, Math.round(10.5 * s)) + "px 'Cinzel', Georgia, serif";
    ctx.fillText(SCROLL_CONFIG.eyebrow.split("").join(" "), centerX, py(yEyebrow));

    // Main title
    ctx.fillStyle = "#4d101c";
    ctx.font = "700 " + titleFont + "px 'Cinzel', Georgia, serif";
    ctx.fillText(SCROLL_CONFIG.title, centerX, py(yTitle));

    // Gold hairline divider with center diamond
    const divW = Math.round(84 * s);
    const divY = py(yDiv);
    ctx.strokeStyle = "rgba(160,114,38,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - divW, divY);
    ctx.lineTo(centerX - 8, divY);
    ctx.moveTo(centerX + 8, divY);
    ctx.lineTo(centerX + divW, divY);
    ctx.stroke();
    ctx.fillStyle = "#9b6d24";
    ctx.beginPath();
    ctx.moveTo(centerX, divY - 3.5);
    ctx.lineTo(centerX + 3.5, divY);
    ctx.lineTo(centerX, divY + 3.5);
    ctx.lineTo(centerX - 3.5, divY);
    ctx.closePath();
    ctx.fill();

    // Proclamation body
    ctx.fillStyle = "#3a1b14";
    ctx.font = "italic 500 " + bodyFont + "px 'Cormorant Garamond', Georgia, serif";
    for (let i = 0; i < bodyLines.length; i++) {
      ctx.fillText(bodyLines[i], centerX, py(yBodyStart + i * lineH));
    }

    // Couple names (Great Vibes Royal Script — matches main invitation)
    ctx.fillStyle = "#5a101e";
    ctx.font = "400 " + nameFont + "px 'Great Vibes', 'Cormorant Garamond', cursive";
    ctx.fillText(SCROLL_CONFIG.coupleNames, centerX, py(yNames));

    // Delicate gold hairline separating names from heritage & dates footer
    const ruleW = Math.round(cardW * 0.34);
    const ruleY = py(yFooterRule);
    ctx.strokeStyle = "rgba(160,114,38,0.38)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(centerX - ruleW, ruleY);
    ctx.lineTo(centerX + ruleW, ruleY);
    ctx.stroke();

    // Heritage sub-line
    ctx.fillStyle = "#6e471a";
    ctx.font = "600 " + heritageFont + "px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText(SCROLL_CONFIG.heritageLine, centerX, py(yHeritage));

    // Dates line
    ctx.fillStyle = "#4f2518";
    ctx.font = "600 " + datesFont + "px 'Cinzel', Georgia, serif";
    ctx.fillText(SCROLL_CONFIG.datesLine, centerX, py(yDates));

    return {
      canvas: c,
      cardW: cardW,
      cardH: cardH,
      canvasW: canvasW,
      canvasH: canvasH,
      aspect: canvasW / canvasH,
      maxCornerDist: Math.hypot(0.5 * (canvasW / canvasH), 0.5),
      dpr: dpr
    };
  }

  // ── Precomputed Sorted Burn-Frontier Grid (O(1) Shard Spawning) ────
  function buildSortedBurnCells(cardW, cardH, canvasW, canvasH, aspect) {
    const cols = 52;
    const rows = 44;
    const cells = [];
    const padU = (BLEED + 8) / canvasW;
    const padV = (BLEED + 8) / canvasH;
    const spanU = (cardW - 16) / canvasW;
    const spanV = (cardH - 16) / canvasH;

    for (let r = 0; r < rows; r++) {
      const v = padV + ((r + 0.5) / rows) * spanV;
      for (let c = 0; c < cols; c++) {
        const u = padU + ((c + 0.5) / cols) * spanU;
        cells.push({
          u: u,
          v: v,
          field: jsBurnField(u, v, aspect)
        });
      }
    }
    cells.sort(function (a, b) {
      return a.field - b.field;
    });
    return cells;
  }

  // ── WebGL 1.0 Realistic Pyrolysis + Curled-Lip + Ink-Mist Shader ───
  function initWebGLBurn(glCanvas, baked, preset) {
    const opts = { alpha: true, antialias: true, premultipliedAlpha: true };
    const gl =
      glCanvas.getContext("webgl", opts) ||
      glCanvas.getContext("experimental-webgl", opts);
    if (!gl) return null;

    const vsSrc = [
      "attribute vec2 a_pos;",
      "attribute vec2 a_uv;",
      "varying vec2 v_uv;",
      "void main() {",
      "  v_uv = a_uv;",
      "  gl_Position = vec4(a_pos, 0.0, 1.0);",
      "}"
    ].join("\n");

    const fsSrc = [
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
      "precision highp float;",
      "#else",
      "precision mediump float;",
      "#endif",
      "varying vec2 v_uv;",
      "uniform sampler2D u_tex;",
      "uniform float u_progress;",
      "uniform float u_aspect;",
      "uniform float u_time;",
      "uniform float u_maxDist;",
      "uniform vec3 u_emberCore;",
      "uniform vec3 u_emberMid;",
      "uniform vec3 u_emberLow;",
      "uniform vec3 u_smokeTint;",

      "float hash21(vec2 p) {",
      "  p = fract(p * vec2(123.34, 456.21));",
      "  p += dot(p, p + 45.32);",
      "  return fract(p.x * p.y);",
      "}",
      "float vnoise(vec2 p) {",
      "  vec2 i = floor(p);",
      "  vec2 f = fract(p);",
      "  vec2 u = f * f * (3.0 - 2.0 * f);",
      "  float a = hash21(i);",
      "  float b = hash21(i + vec2(1.0, 0.0));",
      "  float c = hash21(i + vec2(0.0, 1.0));",
      "  float d = hash21(i + vec2(1.0, 1.0));",
      "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
      "}",
      "float fbm(vec2 p) {",
      "  float v = 0.0;",
      "  float a = 0.5;",
      "  for (int i = 0; i < 5; i++) {",
      "    v += a * vnoise(p);",
      "    p = vec2(1.6 * p.x - 1.2 * p.y + 13.7, 1.2 * p.x + 1.6 * p.y + 7.1);",
      "    a *= 0.5;",
      "  }",
      "  return v;",
      "}",
      "float smin(float a, float b, float k) {",
      "  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);",
      "  return mix(b, a, h) - k * h * (1.0 - h);",
      "}",
      "float burnField(vec2 uv) {",
      "  vec2 p = (uv - 0.5) * vec2(u_aspect, 1.0);",
      "  float d1 = length(p - vec2(0.0, 0.01));",
      "  float d2 = length(p - vec2(-0.13 * u_aspect, -0.06)) + 0.08;",
      "  float d3 = length(p - vec2(0.12 * u_aspect, 0.07)) + 0.10;",
      "  float d = smin(d1, smin(d2, d3, 0.15), 0.17);",
      "  vec2 np = p * vec2(3.4, 3.0);",
      "  vec2 warp = vec2(fbm(np + vec2(1.7, 9.2)), fbm(np + vec2(8.3, 2.8)));",
      "  float n = fbm(np + 0.65 * warp);",
      "  return d + n * 0.26;",
      "}",

      "void main() {",
      "  vec4 texel = texture2D(u_tex, v_uv);",
      "  if (u_progress <= 0.0001) {",
      "    gl_FragColor = texel;",
      "    return;",
      "  }",
      "  float ep = u_progress * (0.72 + 0.28 * u_progress);",
      "  float front = mix(-0.08, u_maxDist + 0.38, ep);",
      "  float field = burnField(v_uv);",
      "  float diff = field - front;",
      "  float ramp = smoothstep(0.0, 0.045, u_progress);",
      "  float pyroOuter = 0.115 * ramp;",

      "  if (diff >= pyroOuter) {",
      "    gl_FragColor = texel;",
      "    return;",
      "  }",

      "  if (diff < 0.0) {",
      "    float mistZone = smoothstep(-0.16, -0.005, diff) * (1.0 - smoothstep(0.84, 1.0, u_progress));",
      "    float plume = fbm(v_uv * vec2(7.5, 6.0) + vec2(sin(u_time * 0.5) * 0.18, u_time * 0.55));",
      "    float mAlpha = mistZone * smoothstep(0.32, 0.85, plume) * 0.34 * ramp;",
      "    vec3 mCol = mix(u_smokeTint, u_emberLow * 0.65, smoothstep(-0.045, 0.0, diff) * 0.6);",
      "    gl_FragColor = vec4(mCol * mAlpha, mAlpha);",
      "    return;",
      "  }",

      "  float alpha = texel.a;",
      "  if (alpha < 0.01) {",
      "    float rimGlow = smoothstep(0.028, 0.0, diff) * ramp;",
      "    float sAlpha = rimGlow * 0.22;",
      "    gl_FragColor = vec4(u_emberMid * sAlpha, sAlpha);",
      "    return;",
      "  }",

      "  vec3 base = texel.rgb / alpha;",
      "  float eps = 0.005;",
      "  float fx = burnField(v_uv + vec2(eps, 0.0));",
      "  float fy = burnField(v_uv + vec2(0.0, eps));",
      "  vec2 grad = (vec2(fx - field, fy - field) / eps);",
      "  float gLen = length(grad) + 0.0001;",
      "  vec2 nrm = grad / gLen;",
      "  float curlBand = smoothstep(0.072, 0.012, diff) * ramp;",
      "  float curlLit = clamp(dot(nrm, normalize(vec2(-0.55, -0.6))), -1.0, 1.0);",

      "  float pyro = smoothstep(pyroOuter, 0.024, diff);",
      "  vec3 browned = mix(base, base * vec3(0.56, 0.33, 0.16), pyro * 0.9);",
      "  browned += curlBand * curlLit * vec3(0.11, 0.06, 0.02);",

      "  float charBand = smoothstep(0.052, 0.014, diff);",
      "  float crackN = 1.0 - abs(vnoise(v_uv * 48.0 + vec2(u_time * 0.1, -u_time * 0.15)) * 2.0 - 1.0);",
      "  float crack = pow(clamp(crackN, 0.0, 1.0), 5.0);",
      "  vec3 charCol = vec3(0.055, 0.036, 0.032) + crack * u_emberLow * 0.95 * charBand;",
      "  vec3 col = mix(browned, charCol, charBand * 0.94);",

      "  float flick = 0.86 + 0.18 * vnoise(v_uv * 28.0 + vec2(0.0, u_time * 5.2));",
      "  float eOuter = smoothstep(0.034, 0.004, diff) * flick * ramp;",
      "  float eCore = smoothstep(0.013, 0.0, diff) * flick * ramp;",
      "  col = mix(col, u_emberLow, clamp(eOuter * 0.85, 0.0, 1.0));",
      "  col = mix(col, u_emberMid, clamp(eOuter * 1.15, 0.0, 1.0));",
      "  col += u_emberCore * eCore * 1.25;",

      "  float edgeMask = smoothstep(0.0, 0.0085, diff);",
      "  float outA = alpha * edgeMask;",
      "  gl_FragColor = vec4(col * outA, outA);",
      "}"
    ].join("\n");

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    gl.useProgram(prog);

    const quad = new Float32Array([
      -1, 1, 0, 0,
       1, 1, 1, 0,
      -1,-1, 0, 1,
      -1,-1, 0, 1,
       1, 1, 1, 0,
       1,-1, 1, 1
    ]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "a_pos");
    const aUv = gl.getAttribLocation(prog, "a_uv");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, baked.canvas);

    const uTex = gl.getUniformLocation(prog, "u_tex");
    const uProgress = gl.getUniformLocation(prog, "u_progress");
    const uAspect = gl.getUniformLocation(prog, "u_aspect");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMaxDist = gl.getUniformLocation(prog, "u_maxDist");
    const uECore = gl.getUniformLocation(prog, "u_emberCore");
    const uEMid = gl.getUniformLocation(prog, "u_emberMid");
    const uELow = gl.getUniformLocation(prog, "u_emberLow");
    const uSmoke = gl.getUniformLocation(prog, "u_smokeTint");

    gl.uniform1i(uTex, 0);
    gl.uniform1f(uAspect, baked.aspect);
    gl.uniform1f(uMaxDist, baked.maxCornerDist);
    gl.uniform3fv(uECore, preset.emberCore);
    gl.uniform3fv(uEMid, preset.emberMid);
    gl.uniform3fv(uELow, preset.emberLow);
    gl.uniform3fv(uSmoke, preset.smokeTint);
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);

    function render(progress, timeSec) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uProgress, progress);
      gl.uniform1f(uTime, timeSec);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Pre-warm GPU shader immediately so ignition frame never stutters
    render(0, 0);

    return {
      render: render,
      destroy: function () {
        gl.deleteTexture(tex);
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    };
  }

  // Graceful Canvas 2D fallback (only if WebGL is unavailable)
  function initFallback2D(canvas, baked) {
    const ctx = canvas.getContext("2d");
    return {
      render: function (progress) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (progress <= 0.0001) {
          ctx.drawImage(baked.canvas, 0, 0);
          return;
        }
        ctx.save();
        ctx.drawImage(baked.canvas, 0, 0);
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.5;
        const rad = Math.hypot(cx, cy) * progress * 1.15;
        ctx.globalCompositeOperation = "destination-out";
        const g = ctx.createRadialGradient(cx, cy, rad * 0.65, cx, cy, rad);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      destroy: function () {}
    };
  }

  // ── Restored v4 Visible Torn Parchment Shards (14px–42px) ──────────
  function createShardStamp(baked, u, v, sizePx) {
    const pad = Math.ceil(sizePx * 0.72);
    const box = pad * 2;
    const sc = document.createElement("canvas");
    sc.width = box;
    sc.height = box;
    const ctx = sc.getContext("2d");

    const count = 7 + Math.floor(Math.random() * 4);
    const pts = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.34;
      const rad = sizePx * (0.36 + Math.random() * 0.24);
      pts.push({ x: pad + Math.cos(ang) * rad, y: pad + Math.sin(ang) * rad });
    }

    function tracePoly() {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    }

    ctx.save();
    tracePoly();
    ctx.clip();
    ctx.drawImage(
      baked.canvas,
      0, 0, baked.canvas.width, baked.canvas.height,
      pad - u * baked.canvasW,
      pad - v * baked.canvasH,
      baked.canvasW,
      baked.canvasH
    );
    const burnG = ctx.createRadialGradient(pad, pad, sizePx * 0.14, pad, pad, sizePx * 0.62);
    burnG.addColorStop(0, "rgba(0,0,0,0)");
    burnG.addColorStop(0.75, "rgba(62,32,12,0.42)");
    burnG.addColorStop(1, "rgba(18,10,8,0.88)");
    ctx.fillStyle = burnG;
    ctx.fillRect(0, 0, box, box);
    ctx.restore();

    ctx.save();
    tracePoly();
    ctx.strokeStyle = "rgba(26,14,10,0.86)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    return { canvas: sc, pad: pad, box: box, pts: pts };
  }

  // ── Main Controller ────────────────────────────────────────────────
  function startRoyalScroll() {
    if (activeController) {
      activeController.destroy();
      activeController = null;
    }

    const params = new URLSearchParams(window.location.search);
    const forceReplay = params.get("scroll") === "1";

    // Skip intro cleanly when opening private Host Dashboard (?host=...)
    if (params.get("host") && !forceReplay) {
      return;
    }

    if (SCROLL_CONFIG.showOncePerSession && !forceReplay) {
      try {
        if (sessionStorage.getItem(SESSION_KEY) === "1") return;
      } catch (_) {}
    }

    const reducedMotion =
      SCROLL_CONFIG.respectReducedMotion &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    injectStyles();

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const preset = PRESETS[SCROLL_CONFIG.preset] || PRESETS.gold;
    const audio = createAudioEngine(SCROLL_CONFIG.soundEnabled);

    // Build Overlay DOM
    const overlay = document.createElement("div");
    overlay.id = "rs-overlay";
    overlay.setAttribute("aria-label", "Royal Wedding Scroll Reveal");

    const doorLeft = document.createElement("div");
    doorLeft.className = "rs-door rs-door-left";
    const patLeft = document.createElement("div");
    patLeft.className = "rs-door-pattern";
    patLeft.style.backgroundImage = makeDoorPatternUri("left");
    const seamLeft = document.createElement("div");
    seamLeft.className = "rs-door-seam-glow";
    const rollerLeft = document.createElement("div");
    rollerLeft.className = "rs-roller";
    const fluteLeft = document.createElement("div");
    fluteLeft.className = "rs-roller-flute";
    rollerLeft.appendChild(fluteLeft);
    const finLT = document.createElement("div");
    finLT.className = "rs-finial rs-finial-top";
    const finLB = document.createElement("div");
    finLB.className = "rs-finial rs-finial-bot";
    doorLeft.appendChild(patLeft);
    doorLeft.appendChild(seamLeft);
    doorLeft.appendChild(rollerLeft);
    doorLeft.appendChild(finLT);
    doorLeft.appendChild(finLB);

    const doorRight = document.createElement("div");
    doorRight.className = "rs-door rs-door-right";
    const patRight = document.createElement("div");
    patRight.className = "rs-door-pattern";
    patRight.style.backgroundImage = makeDoorPatternUri("right");
    const seamRight = document.createElement("div");
    seamRight.className = "rs-door-seam-glow";
    const rollerRight = document.createElement("div");
    rollerRight.className = "rs-roller";
    const fluteRight = document.createElement("div");
    fluteRight.className = "rs-roller-flute";
    rollerRight.appendChild(fluteRight);
    const finRT = document.createElement("div");
    finRT.className = "rs-finial rs-finial-top";
    const finRB = document.createElement("div");
    finRB.className = "rs-finial rs-finial-bot";
    doorRight.appendChild(patRight);
    doorRight.appendChild(seamRight);
    doorRight.appendChild(rollerRight);
    doorRight.appendChild(finRT);
    doorRight.appendChild(finRB);

    const stage = document.createElement("div");
    stage.className = "rs-stage";
    const glCanvas = document.createElement("canvas");
    glCanvas.id = "rs-gl-canvas";
    stage.appendChild(glCanvas);

    const fxCanvas = document.createElement("canvas");
    fxCanvas.id = "rs-fx-canvas";

    overlay.appendChild(doorLeft);
    overlay.appendChild(doorRight);
    overlay.appendChild(stage);
    overlay.appendChild(fxCanvas);

    let skipBtn = null;
    if (SCROLL_CONFIG.showSkipButton) {
      skipBtn = document.createElement("button");
      skipBtn.id = "rs-skip-btn";
      skipBtn.className = "rs-ui-btn";
      skipBtn.type = "button";
      skipBtn.textContent = "Skip →";
      overlay.appendChild(skipBtn);
    }

    let muteBtn = null;
    if (SCROLL_CONFIG.soundEnabled) {
      muteBtn = document.createElement("button");
      muteBtn.id = "rs-mute-btn";
      muteBtn.className = "rs-ui-btn";
      muteBtn.type = "button";
      muteBtn.textContent = audio.isMuted() ? "Sound Off" : "Sound On";
      overlay.appendChild(muteBtn);
    }

    document.body.appendChild(overlay);

    // State
    let destroyed = false;
    let rafId = 0;
    let phase = "LOAD"; // LOAD -> HOLD -> ACTIVE -> DONE
    let holdElapsed = 0;
    let activeElapsed = 0;
    let pausedHold = false;
    let lastNow = 0;
    let glRenderer = null;
    let baked = null;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let cardLeft = 0;
    let cardTop = 0;
    let sortedCells = [];
    let shardTargets = [];
    let shardSpawned = 0;
    let cellPtr = 0;
    const fxCtx = fxCanvas.getContext("2d");
    const shards = [];
    const sparks = [];
    const mist = [];
    let doorsCleared = false;
    let scrollRestored = false;

    function restorePageScroll() {
      if (scrollRestored) return;
      scrollRestored = true;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    }

    function markSeen() {
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch (_) {}
    }

    function sizeAll() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cardW = vw >= 520 ? Math.min(460, vw - 64) : Math.min(390, vw - 36);
      const maxCardH = Math.round(vh * 0.74);

      baked = bakeCardCanvas(cardW, maxCardH, dpr);
      glCanvas.width = baked.canvas.width;
      glCanvas.height = baked.canvas.height;
      glCanvas.style.width = baked.canvasW + "px";
      glCanvas.style.height = baked.canvasH + "px";

      cardLeft = (vw - baked.canvasW) * 0.5;
      cardTop = (vh - baked.canvasH) * 0.5;

      fxCanvas.width = Math.round(vw * dpr);
      fxCanvas.height = Math.round(vh * dpr);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sortedCells = buildSortedBurnCells(baked.cardW, baked.cardH, baked.canvasW, baked.canvasH, baked.aspect);
      shardTargets = [];
      const totalShards = clamp(SCROLL_CONFIG.shardCount, 20, 140);
      for (let i = 0; i < totalShards; i++) {
        const idx = clamp(
          Math.floor(((i + 0.15 + Math.random() * 0.7) / totalShards) * sortedCells.length),
          0,
          sortedCells.length - 1
        );
        shardTargets.push(idx);
      }
      shardTargets.sort(function (a, b) {
        return a - b;
      });
    }

    function spawnShardFromCell(cell) {
      const ox = cardLeft + cell.u * baked.canvasW;
      const oy = cardTop + cell.v * baked.canvasH;
      const size = 14 + Math.random() * 28;
      const stamp = createShardStamp(baked, cell.u, cell.v, size);
      const dx = cell.u - 0.5;
      const dy = cell.v - 0.5;
      const len = Math.hypot(dx, dy) + 0.001;
      const speed = 38 + Math.random() * 78;
      shards.push({
        stamp: stamp,
        x: ox,
        y: oy,
        vx: (dx / len) * speed + (Math.random() - 0.5) * 44,
        vy: (dy / len) * speed * 0.45 - (62 + Math.random() * 92),
        rot: (Math.random() - 0.5) * 1.4,
        vrot: (Math.random() - 0.5) * 3.8,
        pitch: Math.random() * Math.PI * 2,
        vpitch: 2.2 + Math.random() * 3.4,
        roll: Math.random() * Math.PI * 2,
        vroll: 1.4 + Math.random() * 2.8,
        age: 0,
        life: 1.15 + Math.random() * 1.25,
        emberLife: 0.55 + Math.random() * 0.65,
        wobblePhase: Math.random() * Math.PI * 2,
        size: size
      });
    }

    function spawnSpark(cell) {
      const ox = cardLeft + cell.u * baked.canvasW;
      const oy = cardTop + cell.v * baked.canvasH;
      sparks.push({
        x: ox + (Math.random() - 0.5) * 10,
        y: oy + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 85,
        vy: -(55 + Math.random() * 140),
        r: 1.0 + Math.random() * 2.1,
        age: 0,
        life: 0.45 + Math.random() * 0.85,
        color: preset.sparkColors[Math.floor(Math.random() * preset.sparkColors.length)]
      });
    }

    function spawnMist(cell) {
      const ox = cardLeft + cell.u * baked.canvasW;
      const oy = cardTop + cell.v * baked.canvasH;
      mist.push({
        x: ox + (Math.random() - 0.5) * 18,
        y: oy + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: -(22 + Math.random() * 44),
        r: 18 + Math.random() * 28,
        grow: 24 + Math.random() * 26,
        age: 0,
        life: 0.9 + Math.random() * 0.9,
        color: preset.mistColors[Math.floor(Math.random() * preset.mistColors.length)]
      });
    }

    function drawFx(dt) {
      fxCtx.clearRect(0, 0, vw, vh);

      // 1. Soft rising Ink & Mist puffs behind shards
      for (let i = mist.length - 1; i >= 0; i--) {
        const m = mist[i];
        m.age += dt;
        if (m.age >= m.life) {
          mist.splice(i, 1);
          continue;
        }
        const t = m.age / m.life;
        m.x += (m.vx + Math.sin(m.age * 3.1) * 12) * dt;
        m.y += m.vy * dt;
        const rad = m.r + m.grow * t;
        const alpha = Math.sin(t * Math.PI) * 0.9;
        fxCtx.save();
        fxCtx.globalAlpha = alpha;
        const g = fxCtx.createRadialGradient(m.x, m.y, rad * 0.1, m.x, m.y, rad);
        g.addColorStop(0, m.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        fxCtx.fillStyle = g;
        fxCtx.beginPath();
        fxCtx.arc(m.x, m.y, rad, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // 2. Visible torn parchment shards carrying real cropped card artwork
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.age += dt;
        if (s.age >= s.life) {
          shards.splice(i, 1);
          continue;
        }
        const t = s.age / s.life;
        const drag = Math.exp(-1.15 * dt);
        s.vx = s.vx * drag + Math.sin(s.age * 5.2 + s.wobblePhase) * 26 * dt;
        s.vy = s.vy * drag - 32 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;
        s.pitch += s.vpitch * dt;
        s.roll += s.vroll * dt;

        const cp = Math.cos(s.pitch);
        const cr = Math.cos(s.roll);
        const scaleX = (cp >= 0 ? 1 : -1) * Math.max(0.18, Math.abs(cp));
        const scaleY = Math.max(0.24, Math.abs(cr));
        const alpha = t < 0.72 ? 1 : 1 - smoothstep(0.72, 1.0, t);

        fxCtx.save();
        fxCtx.globalAlpha = alpha;
        fxCtx.translate(s.x, s.y);
        fxCtx.rotate(s.rot);
        fxCtx.scale(scaleX, scaleY);

        fxCtx.drawImage(
          s.stamp.canvas,
          -s.stamp.pad,
          -s.stamp.pad,
          s.stamp.box,
          s.stamp.box
        );

        if (cp < 0) {
          fxCtx.fillStyle = "rgba(44,24,14,0.34)";
          fxCtx.beginPath();
          const pts = s.stamp.pts;
          fxCtx.moveTo(pts[0].x - s.stamp.pad, pts[0].y - s.stamp.pad);
          for (let k = 1; k < pts.length; k++) {
            fxCtx.lineTo(pts[k].x - s.stamp.pad, pts[k].y - s.stamp.pad);
          }
          fxCtx.closePath();
          fxCtx.fill();
        }

        if (s.age < s.emberLife) {
          const hot = 1 - s.age / s.emberLife;
          const pts = s.stamp.pts;
          fxCtx.strokeStyle =
            "rgba(" +
            Math.round(preset.emberMid[0] * 255) + "," +
            Math.round(preset.emberMid[1] * 255) + "," +
            Math.round(preset.emberMid[2] * 255) + "," +
            (hot * 0.92).toFixed(3) + ")";
          fxCtx.lineWidth = 1.6 + hot * 1.4;
          fxCtx.beginPath();
          const segCount = Math.min(3, pts.length - 1);
          fxCtx.moveTo(pts[0].x - s.stamp.pad, pts[0].y - s.stamp.pad);
          for (let k = 1; k <= segCount; k++) {
            fxCtx.lineTo(pts[k].x - s.stamp.pad, pts[k].y - s.stamp.pad);
          }
          fxCtx.stroke();
        }
        fxCtx.restore();
      }

      // 3. Hot sparks & tiny embers
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.age += dt;
        if (sp.age >= sp.life) {
          sparks.splice(i, 1);
          continue;
        }
        const t = sp.age / sp.life;
        sp.vx += Math.sin(sp.age * 9.0 + i) * 35 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        fxCtx.save();
        fxCtx.globalAlpha = 1 - t;
        fxCtx.fillStyle = sp.color;
        fxCtx.beginPath();
        fxCtx.arc(sp.x, sp.y, sp.r * (1 - t * 0.45), 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      if (glRenderer) glRenderer.destroy();
      audio.destroy();
      restorePageScroll();
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (activeController && activeController.overlay === overlay) {
        activeController = null;
      }
    }

    function skipNow() {
      markSeen();
      overlay.style.transition = "opacity 0.38s ease";
      overlay.style.opacity = "0";
      overlay.style.pointerEvents = "none";
      restorePageScroll();
      setTimeout(destroy, 400);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") skipNow();
    }

    function onVisibility() {
      if (!document.hidden) {
        lastNow = performance.now();
      }
    }

    function onResize() {
      if (phase === "HOLD") {
        sizeAll();
        if (glRenderer) glRenderer.destroy();
        glRenderer = initWebGLBurn(glCanvas, baked, preset) || initFallback2D(glCanvas, baked);
        glRenderer.render(0, 0);
      }
    }

    function beginBurn() {
      if (phase !== "HOLD") return;
      phase = "ACTIVE";
      activeElapsed = 0;
      markSeen();
      audio.playChime();
      audio.playBurnSwell(SCROLL_CONFIG.burnMs / 1000);
      [rollerLeft, rollerRight, finLT, finLB, finRT, finRB].forEach(function (el) {
        el.classList.add("rs-roller-on");
      });
    }

    function tick(now) {
      if (destroyed) return;
      const dt = clamp((now - lastNow) / 1000, 0, MAX_DT);
      lastNow = now;

      if (phase === "HOLD") {
        if (!pausedHold) {
          holdElapsed += dt * 1000;
          if (holdElapsed >= SCROLL_CONFIG.holdMs) {
            beginBurn();
          }
        }
      } else if (phase === "ACTIVE") {
        activeElapsed += dt * 1000;

        // 1. WebGL Burn Progress
        const burnProg = clamp(activeElapsed / SCROLL_CONFIG.burnMs, 0, 1);
        if (glRenderer) {
          glRenderer.render(burnProg, activeElapsed / 1000);
        }

        // 2. Walk pre-sorted contour grid & emit real-artwork shards, sparks, ink mist
        const front = mix(-0.08, baked.maxCornerDist + 0.38, easeBurn(burnProg));
        while (cellPtr < sortedCells.length && sortedCells[cellPtr].field <= front + 0.025) {
          const cell = sortedCells[cellPtr];
          if (cellPtr % 24 === 0 && burnProg > 0.03 && burnProg < 0.96) {
            spawnSpark(cell);
          }
          if (cellPtr % 48 === 0 && burnProg > 0.04 && burnProg < 0.92) {
            spawnMist(cell);
          }
          cellPtr++;
        }
        while (shardSpawned < shardTargets.length && shardTargets[shardSpawned] <= cellPtr) {
          spawnShardFromCell(sortedCells[shardTargets[shardSpawned]]);
          shardSpawned++;
        }

        // 3. Synchronized GPU-composited Darbar Dual doors (Part Behind!)
        if (activeElapsed >= SCROLL_CONFIG.doorDelayMs) {
          const doorT = clamp(
            (activeElapsed - SCROLL_CONFIG.doorDelayMs) / SCROLL_CONFIG.doorMs,
            0,
            1
          );
          const eased = easeInOutQuad(doorT);
          const shiftPct = eased * 104;
          doorLeft.style.transform = "translate3d(-" + shiftPct.toFixed(3) + "%,0,0)";
          doorRight.style.transform = "translate3d(" + shiftPct.toFixed(3) + "%,0,0)";

          const fluteShift = eased * 160;
          fluteLeft.style.transform = "translate3d(0," + fluteShift.toFixed(2) + "px,0)";
          fluteRight.style.transform = "translate3d(0,-" + fluteShift.toFixed(2) + "px,0)";

          if (!doorsCleared && doorT >= 0.62) {
            doorsCleared = true;
            overlay.style.pointerEvents = "none";
            glCanvas.style.pointerEvents = "none";
            restorePageScroll();
            if (skipBtn) skipBtn.style.opacity = "0";
            if (muteBtn) muteBtn.style.opacity = "0";
          }
        }

        drawFx(dt);

        const allSettled =
          burnProg >= 1 &&
          activeElapsed >= SCROLL_CONFIG.doorDelayMs + SCROLL_CONFIG.doorMs &&
          shards.length === 0 &&
          sparks.length === 0 &&
          mist.length === 0;
        if (allSettled) {
          phase = "DONE";
          destroy();
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    // Interactions
    if (skipBtn) skipBtn.addEventListener("click", skipNow);
    if (muteBtn) {
      muteBtn.addEventListener("click", function () {
        const isMuted = audio.toggleMute();
        muteBtn.textContent = isMuted ? "Sound Off" : "Sound On";
      });
    }
    overlay.addEventListener("pointerdown", function () {
      audio.unlock();
    }, { once: true });

    // Hold-to-pause reading time (hover on desktop, press-and-hold on mobile)
    glCanvas.addEventListener("mouseenter", function () {
      if (phase === "HOLD") pausedHold = true;
    });
    glCanvas.addEventListener("mouseleave", function () {
      pausedHold = false;
    });
    glCanvas.addEventListener("touchstart", function () {
      if (phase === "HOLD") pausedHold = true;
    }, { passive: true });
    glCanvas.addEventListener("touchend", function () {
      pausedHold = false;
    }, { passive: true });

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    activeController = { overlay: overlay, destroy: destroy };

    // Wait briefly for fonts so baked parchment text renders crisp on frame 0
    ensureFonts().then(function () {
      if (destroyed) return;
      sizeAll();
      glRenderer =
        initWebGLBurn(glCanvas, baked, preset) || initFallback2D(glCanvas, baked);
      glRenderer.render(0, 0);

      if (reducedMotion) {
        markSeen();
        setTimeout(skipNow, 1600);
        return;
      }

      phase = "HOLD";
      holdElapsed = 0;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    });
  }

  window.replayRoyalScroll = startRoyalScroll;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startRoyalScroll);
  } else {
    startRoyalScroll();
  }
})();
