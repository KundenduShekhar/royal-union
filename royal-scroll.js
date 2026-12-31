/* ============================================================
   THE ROYAL UNION — OPENING VELVET DOOR & DECREE SCROLL
   Drop-in script for index.html (<script src="royal-scroll.js" defer></script>)
   - Tight, balanced mobile & desktop card spacing (no empty gap below names)
   - Updated couple names, Begusarai × Karwar heritage & exact 2027 dates
   - Auto-skips when opening the private Host Dashboard (?host=...)
============================================================ */
(function () {
  "use strict";

  const SCROLL_CONFIG = {
    decreeLabel: "BY ROYAL DECREE",
    title: "THE ROYAL UNION",
    line1: "Two worlds, one timeless promise.",
    line2: "From the sacred artistry of Mithila to the golden shores of Karwar, we joyfully invite you to celebrate the beginning of forever.",
    coupleNames: "Kundendu & Poorva",
    heritageLine: "Maithili (Begusarai) · Konkani (Karwar)",
    datesLine: "ENGAGEMENT · 11 FEB 2027   |   MARRIAGE · 17 MAY 2027",
    tapHint: "Tap anywhere to open",
    autoOpenMs: 4200, // Set to 0 if you prefer guests to always tap to open
    skipOnHostUrl: true
  };

  // Skip intro immediately when opening private Host Dashboard (?host=...)
  try {
    const params = new URLSearchParams(window.location.search);
    if (SCROLL_CONFIG.skipOnHostUrl && params.get("host")) {
      return;
    }
  } catch (e) {}

  // Avoid duplicate injection
  if (document.getElementById("rsOverlay")) return;

  // Check reduced motion preference
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Inject scoped stylesheet
  const style = document.createElement("style");
  style.id = "rsStyles";
  style.textContent = `
    .rs-overlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px 16px;
      overflow: hidden;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      background: transparent;
      transition: opacity 0.45s ease;
    }
    .rs-overlay.rs-done {
      opacity: 0;
      pointer-events: none;
    }

    /* Double Velvet Doors */
    .rs-door {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 50.5%;
      background-color: #380811;
      overflow: hidden;
      transition: transform 1.08s cubic-bezier(0.74, 0, 0.22, 1);
      will-change: transform;
    }
    .rs-door-left {
      left: 0;
      background-image:
        linear-gradient(90deg, #25040A 0%, #3E0913 55%, #4A0C18 92%, #240409 100%);
      border-right: 1px solid rgba(216, 178, 94, 0.32);
      box-shadow: inset -18px 0 36px rgba(0, 0, 0, 0.48);
    }
    .rs-door-right {
      right: 0;
      background-image:
        linear-gradient(270deg, #25040A 0%, #3E0913 55%, #4A0C18 92%, #240409 100%);
      border-left: 1px solid rgba(216, 178, 94, 0.32);
      box-shadow: inset 18px 0 36px rgba(0, 0, 0, 0.48);
    }
    .rs-door-pattern {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0.24;
      pointer-events: none;
    }

    /* Center Golden Seam Glow */
    .rs-seam-glow {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 50%;
      width: 3px;
      transform: translateX(-50%);
      background: linear-gradient(180deg, transparent 0%, rgba(245, 218, 138, 0.65) 50%, transparent 100%);
      box-shadow: 0 0 26px rgba(242, 210, 130, 0.55);
      opacity: 0.4;
      transition: opacity 0.45s ease, width 0.55s ease;
      pointer-events: none;
      z-index: 2;
    }

    /* Opening Door Transition */
    .rs-overlay.rs-opening .rs-door-left {
      transform: translateX(-102%);
    }
    .rs-overlay.rs-opening .rs-door-right {
      transform: translateX(102%);
    }
    .rs-overlay.rs-opening .rs-seam-glow {
      width: 28px;
      opacity: 0;
    }

    /* Royal Decree Parchment Card — Compact, Balanced Spacing on All Screens */
    .rs-card {
      position: relative;
      z-index: 4;
      width: min(500px, 92vw);
      height: auto;
      background:
        radial-gradient(circle at 50% 38%, #FDF7E6 0%, #F5E7C7 66%, #E8D2A1 100%);
      border: 2px solid #D8B25E;
      border-radius: 12px;
      padding: clamp(22px, 4.4vw, 34px) clamp(20px, 5vw, 38px) clamp(20px, 4vw, 28px);
      text-align: center;
      color: #4A181F;
      box-shadow:
        0 26px 68px rgba(0, 0, 0, 0.72),
        0 0 40px rgba(216, 178, 94, 0.2),
        inset 0 0 0 4px rgba(255, 250, 238, 0.55),
        inset 0 0 28px rgba(155, 112, 42, 0.2);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(10px, 2vw, 15px);
      animation: rsCardIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
      transition: transform 0.55s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.45s ease, filter 0.45s ease;
    }
    @keyframes rsCardIn {
      from { opacity: 0; transform: translateY(14px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .rs-overlay.rs-opening .rs-card {
      opacity: 0;
      transform: scale(1.04);
      filter: brightness(1.12);
    }

    /* Ornate Gold L-Bracket Corner Flourishes */
    .rs-corner {
      position: absolute;
      width: 24px;
      height: 24px;
      pointer-events: none;
    }
    .rs-corner.tl { top: 9px; left: 9px; }
    .rs-corner.tr { top: 9px; right: 9px; transform: scaleX(-1); }
    .rs-corner.bl { bottom: 9px; left: 9px; transform: scaleY(-1); }
    .rs-corner.br { bottom: 9px; right: 9px; transform: scale(-1, -1); }

    .rs-crest {
      width: 30px;
      height: 18px;
      display: block;
      margin-bottom: -4px;
    }
    .rs-decree {
      font-family: 'Cinzel', Georgia, serif;
      font-size: clamp(8.5px, 2.2vw, 10px);
      font-weight: 600;
      letter-spacing: 0.28em;
      color: #8A642B;
      text-transform: uppercase;
    }
    .rs-title {
      font-family: 'Cinzel', Georgia, serif;
      font-size: clamp(20px, 5.6vw, 31px);
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #5C0E1B;
      line-height: 1.08;
      margin-top: -3px;
    }
    .rs-divider {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: min(210px, 68%);
      margin: -2px 0 2px;
    }
    .rs-divider::before,
    .rs-divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, transparent, #C4973D, transparent);
    }
    .rs-divider-dot {
      color: #A67926;
      font-size: 9px;
      line-height: 1;
    }

    .rs-copy {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: clamp(14.5px, 3.7vw, 17.5px);
      line-height: 1.44;
      color: #4A241A;
      max-width: 400px;
    }
    .rs-copy-lead {
      display: block;
      margin-bottom: 3px;
      font-weight: 600;
    }

    /* Couple Names — Tightly Anchored With Zero Empty Void Below */
    .rs-names {
      font-family: 'Great Vibes', 'Cormorant Garamond', cursive;
      font-size: clamp(32px, 8.8vw, 48px);
      font-weight: 400;
      line-height: 1.16;
      color: #5C0E1B;
      text-shadow: 0 1px 0 rgba(255, 252, 240, 0.85);
      white-space: nowrap;
      padding: 2px 6px 0;
      margin: 2px 0 0;
    }

    /* Footer Block — Directly Below Names With Clean Hairline Rule */
    .rs-footer {
      width: 100%;
      padding-top: clamp(10px, 2.2vw, 14px);
      margin-top: 2px;
      border-top: 1px solid rgba(180, 134, 52, 0.34);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .rs-heritage {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(12.5px, 3.2vw, 14.5px);
      font-weight: 600;
      color: #6B3C22;
      letter-spacing: 0.02em;
    }
    .rs-dates {
      font-family: 'Cinzel', Georgia, serif;
      font-size: clamp(8.5px, 2.3vw, 10.5px);
      font-weight: 700;
      letter-spacing: 0.11em;
      color: #5C0E1B;
      text-transform: uppercase;
      line-height: 1.4;
    }
    .rs-tap-hint {
      margin-top: 4px;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 8px;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #9A7130;
      animation: rsPulse 2s ease-in-out infinite;
    }
    @keyframes rsPulse {
      0%, 100% { opacity: 0.48; }
      50% { opacity: 1; }
    }

    /* Discreet Skip Pill (Bottom Right) */
    .rs-skip {
      position: fixed;
      right: 18px;
      bottom: max(18px, env(safe-area-inset-bottom, 18px));
      z-index: 6;
      border: 1px solid rgba(216, 178, 94, 0.58);
      background: rgba(28, 5, 9, 0.78);
      color: #F2D282;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      padding: 8px 15px;
      border-radius: 999px;
      cursor: pointer;
      backdrop-filter: blur(6px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
      transition: all 0.2s ease;
    }
    .rs-skip:hover {
      background: linear-gradient(135deg, #F5DA8A 0%, #D9AA46 55%, #B88625 100%);
      color: #31060C;
      border-color: transparent;
    }
    .rs-overlay.rs-opening .rs-skip {
      opacity: 0;
      pointer-events: none;
    }

    /* Extra Tightening on Narrow / Short Mobile Screens */
    @media (max-width: 480px) {
      .rs-card {
        width: min(400px, 92vw);
        padding: 20px 18px 18px;
        gap: 9px;
      }
      .rs-copy {
        line-height: 1.38;
      }
      .rs-footer {
        padding-top: 10px;
      }
      .rs-dates {
        letter-spacing: 0.08em;
      }
    }
    @media (max-width: 350px) {
      .rs-dates {
        font-size: 8px;
        letter-spacing: 0.05em;
      }
    }
  `;
  document.head.appendChild(style);

  // Decorative Mithila (Left) and Konkani (Right) Line-Art Door Patterns
  const LEFT_PATTERN_SVG = `
    <svg class="rs-door-pattern" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id="rsMithilaPat" width="160" height="160" patternUnits="userSpaceOnUse">
          <rect x="8" y="8" width="144" height="144" fill="none" stroke="#D8B25E" stroke-width="0.9" stroke-dasharray="3 3"/>
          <circle cx="80" cy="80" r="26" fill="none" stroke="#D8B25E" stroke-width="0.9"/>
          <path d="M80,48 C68,64 68,96 80,112 C92,96 92,64 80,48 Z" fill="none" stroke="#D8B25E" stroke-width="0.9"/>
          <path d="M48,80 C64,68 96,68 112,80 C96,92 64,92 48,80 Z" fill="none" stroke="#D8B25E" stroke-width="0.9"/>
          <path d="M24,28 Q42,16 60,28 Q42,40 24,28 Z" fill="none" stroke="#D8B25E" stroke-width="0.8"/>
          <path d="M100,132 Q118,120 136,132 Q118,144 100,132 Z" fill="none" stroke="#D8B25E" stroke-width="0.8"/>
          <circle cx="80" cy="80" r="4" fill="#D8B25E"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#rsMithilaPat)"/>
    </svg>`;

  const RIGHT_PATTERN_SVG = `
    <svg class="rs-door-pattern" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id="rsKonkanPat" width="160" height="160" patternUnits="userSpaceOnUse">
          <rect x="8" y="8" width="144" height="144" fill="none" stroke="#D8B25E" stroke-width="0.9" stroke-dasharray="3 3"/>
          <path d="M80,126 L80,58" fill="none" stroke="#D8B25E" stroke-width="1"/>
          <path d="M80,60 Q58,48 44,64 M80,60 Q102,48 116,64 M80,58 Q62,36 52,40 M80,58 Q98,36 108,40" fill="none" stroke="#D8B25E" stroke-width="0.9"/>
          <path d="M26,118 Q52,108 80,118 T134,118" fill="none" stroke="#D8B25E" stroke-width="0.85"/>
          <path d="M26,130 Q52,120 80,130 T134,130" fill="none" stroke="#D8B25E" stroke-width="0.85"/>
          <circle cx="80" cy="34" r="5" fill="none" stroke="#D8B25E" stroke-width="0.9"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#rsKonkanPat)"/>
    </svg>`;

  const CORNER_SVG = `
    <svg viewBox="0 0 26 26" fill="none" stroke="#B78932" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
      <path d="M2,22 L2,2 L22,2"/>
      <path d="M6,16 L6,6 L16,6" stroke-width="0.9" opacity="0.7"/>
      <circle cx="10.5" cy="10.5" r="1.5" fill="#B78932" stroke="none"/>
    </svg>`;

  const CREST_SVG = `
    <svg class="rs-crest" viewBox="0 0 40 24" fill="none" aria-hidden="true">
      <path d="M20,3 C17,9 17,15 20,19 C23,15 23,9 20,3 Z" fill="#C29137"/>
      <path d="M20,19 C13,17 9,12 7,8 C13,9 17,13 20,19 Z" fill="#D8B25E"/>
      <path d="M20,19 C27,17 31,12 33,8 C27,9 23,13 20,19 Z" fill="#D8B25E"/>
      <circle cx="20" cy="21" r="1.4" fill="#8A642B"/>
    </svg>`;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (m) {
      return {
        "&": "&" + "amp;",
        "<": "&" + "lt;",
        ">": "&" + "gt;",
        '"': "&" + "quot;",
        "'": "&" + "#39;"
      }[m];
    });
  }

  // Build Overlay DOM
  const overlay = document.createElement("div");
  overlay.id = "rsOverlay";
  overlay.className = "rs-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "The Royal Union Invitation Decree");

  overlay.innerHTML = `
    <div class="rs-door rs-door-left">${LEFT_PATTERN_SVG}</div>
    <div class="rs-door rs-door-right">${RIGHT_PATTERN_SVG}</div>
    <div class="rs-seam-glow"></div>

    <div class="rs-card" id="rsCard">
      <div class="rs-corner tl">${CORNER_SVG}</div>
      <div class="rs-corner tr">${CORNER_SVG}</div>
      <div class="rs-corner bl">${CORNER_SVG}</div>
      <div class="rs-corner br">${CORNER_SVG}</div>

      ${CREST_SVG}
      <div class="rs-decree">${esc(SCROLL_CONFIG.decreeLabel)}</div>
      <div class="rs-title">${esc(SCROLL_CONFIG.title)}</div>
      <div class="rs-divider"><span class="rs-divider-dot">◆</span></div>

      <p class="rs-copy">
        <span class="rs-copy-lead">${esc(SCROLL_CONFIG.line1)}</span>
        ${esc(SCROLL_CONFIG.line2)}
      </p>

      <div class="rs-names" id="rsNames">${esc(SCROLL_CONFIG.coupleNames)}</div>

      <div class="rs-footer">
        <div class="rs-heritage">${esc(SCROLL_CONFIG.heritageLine)}</div>
        <div class="rs-dates">${esc(SCROLL_CONFIG.datesLine)}</div>
        <div class="rs-tap-hint">${esc(SCROLL_CONFIG.tapHint)}</div>
      </div>
    </div>

    <button class="rs-skip" id="rsSkipBtn" type="button">SKIP →</button>
  `;

  function fitScrollNames() {
    const el = document.getElementById("rsNames");
    const card = document.getElementById("rsCard");
    if (!el || !card) return;
    el.style.fontSize = "";
    const maxW = card.clientWidth - 40;
    if (maxW <= 0) return;
    const cur = parseFloat(window.getComputedStyle(el).fontSize);
    const w = el.scrollWidth;
    if (w > maxW) {
      el.style.fontSize = Math.max(22, Math.floor((cur * (maxW / w)) * 10) / 10) + "px";
    }
  }

  let opened = false;
  let autoTimer = null;

  function openRoyalDoors(immediate) {
    if (opened) return;
    opened = true;
    clearTimeout(autoTimer);

    if (immediate || prefersReducedMotion) {
      overlay.classList.add("rs-done");
      document.body.style.overflow = "";
      setTimeout(function () {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 280);
      return;
    }

    overlay.classList.add("rs-opening");
    setTimeout(function () {
      overlay.classList.add("rs-done");
      document.body.style.overflow = "";
    }, 980);
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 1450);
  }

  function mount() {
    document.body.style.overflow = "hidden";
    document.body.appendChild(overlay);
    requestAnimationFrame(fitScrollNames);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        requestAnimationFrame(fitScrollNames);
      });
    }

    const skipBtn = document.getElementById("rsSkipBtn");
    if (skipBtn) {
      skipBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        openRoyalDoors(true);
      });
    }

    overlay.addEventListener("click", function () {
      openRoyalDoors(false);
    });

    window.addEventListener("resize", fitScrollNames);

    if (SCROLL_CONFIG.autoOpenMs > 0) {
      autoTimer = setTimeout(function () {
        openRoyalDoors(false);
      }, SCROLL_CONFIG.autoOpenMs);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
