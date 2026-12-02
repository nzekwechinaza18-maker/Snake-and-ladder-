/* Royal Arena — Sparkle Arcade visual refresh.
   Original visual language: bright tabletop arcade, candy-colour accents,
   polished glass surfaces and playful motion. Gameplay rules are untouched. */
(() => {
  if (window.__royalSparkleLoaded) return;
  window.__royalSparkleLoaded = true;

  const css = `
    :root {
      color-scheme: light;
      --ra-ink: #203b55;
      --ra-sky: #56bdf4;
      --ra-blue: #258fdb;
      --ra-pink: #ff78b4;
      --ra-violet: #9d8aff;
      --ra-mint: #5bd9b2;
      --ra-lemon: #ffd65e;
      --ra-paper: #ffffff;
      --ra-line: #d8eaf6;
      --ra-shadow: 0 14px 34px rgba(55,126,174,.16);
    }

    html, body { background: #f5faff !important; color: var(--ra-ink) !important; }
    body {
      background:
        radial-gradient(ellipse at 8% 4%, #bceaff 0, transparent 30%),
        radial-gradient(ellipse at 95% 10%, #ffd9eb 0, transparent 27%),
        radial-gradient(ellipse at 85% 95%, #e2dcff 0, transparent 30%),
        linear-gradient(145deg,#fff 0%,#f5fbff 48%,#edf6ff 100%) !important;
      background-attachment: fixed !important;
    }
    .app { gap: 13px !important; }
    .top, .panel, .player, .sh-head, .sh-card {
      color: var(--ra-ink) !important;
      background: linear-gradient(145deg,#fff 0%,#f8fcff 68%,#eef8ff 100%) !important;
      border: 1px solid var(--ra-line) !important;
      border-radius: 20px !important;
      box-shadow: 0 5px 0 #dcecf6, var(--ra-shadow), inset 0 1px #fff !important;
    }
    .top {
      position: relative; isolation: isolate; overflow: hidden;
      padding: 12px 15px !important;
    }
    .top:before {
      content:""; position:absolute; z-index:-1; inset:0; pointer-events:none;
      background: linear-gradient(110deg,transparent 15%,#fff 48%,transparent 72%);
      transform:translateX(-130%); animation:raGloss 7s ease-in-out infinite;
    }
    .mark {
      background: linear-gradient(145deg,#fff,#bdeaff 54%,#83d2ff) !important;
      color:#176eaa !important; border:1px solid #c4e9fb !important;
      border-radius:15px !important; box-shadow:0 7px 18px #68bce844,inset 0 1px #fff !important;
    }
    .title { color:#1e4a6b !important; letter-spacing:.045em !important; text-shadow:none !important; }
    .sub,.pstat,.turn-hint,.rules { color:#718ba0 !important; }
    .actions { gap:7px !important; flex-wrap:wrap; justify-content:flex-end; }
    button,.sh-btn,.rg-btn {
      border:1px solid #c8e6f7 !important;
      border-radius:14px !important;
      color:#286083 !important;
      background:linear-gradient(180deg,#fff 0%,#eaf7ff 100%) !important;
      box-shadow:0 4px 0 #d4eaf6,0 7px 16px #5e9fc51c !important;
      font-weight:850 !important;
      transition:transform .18s ease,box-shadow .18s ease,filter .18s ease !important;
    }
    button:not(:disabled):active,.sh-btn:not(:disabled):active,.rg-btn:not(:disabled):active {
      transform:translateY(2px) scale(.975) !important;
      box-shadow:0 1px 0 #c8e3f3 !important;
    }
    button.primary,.intro-primary,.sh-primary,.rg-btn.primary,#startBtn,#rollBtn {
      color:#fff !important;
      border:1px solid #80d1ff !important;
      background:linear-gradient(115deg,#8cddff 0%,#48b7f2 48%,#278fe0 100%) !important;
      box-shadow:0 5px 0 #1876ba,0 11px 23px #45b5ee4d !important;
      text-shadow:0 1px 2px #1269a955 !important;
    }
    #rollBtn {
      min-height:56px !important; min-width:150px !important; border-radius:17px !important;
      font-size:15px !important; letter-spacing:.035em;
      animation:raRollPulse 2.8s ease-in-out infinite;
    }
    .players { gap:9px !important; }
    .player { padding:10px 12px !important; position:relative; overflow:hidden; }
    .player.active {
      border:2px solid #69c8f6 !important;
      background:linear-gradient(145deg,#fff,#e4f6ff) !important;
      box-shadow:0 0 0 4px #75d0ff30,0 8px 24px #56b8e644 !important;
      animation:raActive 2.2s ease-in-out infinite;
    }
    .piece-icon { color:#269bdf !important; text-shadow:0 4px 8px #60a9d344 !important; }
    .pname,.turn-title { color:#214e70 !important; }
    .scene-frame {
      border:7px solid #fff !important; border-radius:27px !important;
      background:radial-gradient(ellipse at 50% 35%,#e9fcff 0%,#bfeaff 48%,#d9d5ff 100%) !important;
      box-shadow:0 8px 0 #cfe5f2,0 20px 44px #4d91b82b,inset 0 0 0 1px #bce6f8,inset 0 2px 18px #fff !important;
      isolation:isolate;
    }
    .scene-frame:after {
      content:""; position:absolute; inset:0; z-index:2; pointer-events:none;
      border-radius:19px;
      background:linear-gradient(135deg,#ffffff77,transparent 32%,transparent 72%,#ffffff44);
    }
    .die-readout {
      color:#2b658b !important; border:1px solid #bfe5f8 !important;
      background:linear-gradient(145deg,#fff,#e8f7ff) !important;
      border-radius:16px !important; box-shadow:0 6px 18px #438bb52b !important;
    }
    .die-readout b { color:#168bd1 !important; text-shadow:0 0 14px #8cdbff; }
    .scene-hint { color:#3f799d !important; background:#ffffffdf !important; border:1px solid #c7e8f8 !important; border-radius:12px !important; }
    .turnbar { padding:13px 15px !important; }
    #powerBtn { background:linear-gradient(135deg,#f0eaff,#dfeaff) !important;color:#6b58a8 !important;border:1px solid #d6d0f6 !important; }
    .message { color:#456b85 !important; background:linear-gradient(120deg,#fff,#eff8ff) !important;border:1px solid #dcecf6 !important;border-radius:15px !important; }
    .rules { letter-spacing:.025em; }
    .overlay { background:#dcecf4b8 !important; backdrop-filter:blur(16px) saturate(1.25) !important; }
    .modal {
      color:var(--ra-ink) !important; border:1px solid #c9e8f8 !important;
      border-radius:29px !important;
      background:
        radial-gradient(circle at 8% 5%,#dff5ff 0,transparent 35%),
        radial-gradient(circle at 96% 8%,#ffe7f2 0,transparent 32%),
        linear-gradient(145deg,#fff,#f1f9ff 68%,#f5f0ff) !important;
      box-shadow:0 28px 85px #397ba33b,0 0 0 7px #ffffffb8,inset 0 1px #fff !important;
    }
    .modal h2 { color:#20577f !important; text-shadow:none !important; }
    .modal p,.modal label,.small { color:#71899d !important; }
    .modal select { color:#294d68 !important;background:#fff !important;border:1px solid #c7e4f4 !important;border-radius:13px !important; }
    .hero-orbit {
      background:radial-gradient(circle at 35% 25%,#fff,#b9eaff 40%,#b9aaff 72%,#ffcce2) !important;
      border:5px solid #fff !important;
      box-shadow:inset 0 0 0 5px #c2e9fa,0 0 0 7px #dff4ff,0 0 34px #75c8ff66 !important;
    }
    .hero-bishop { color:#fff !important;text-shadow:0 4px 0 #338ac0,0 9px 14px #286c9a66 !important; }
    .hero-die { background:linear-gradient(145deg,#fff,#bdeaff) !important;border:2px solid #fff !important;color:#2177a8 !important; }
    #socialHub {
      color:var(--ra-ink) !important;
      background:radial-gradient(ellipse at 12% 0%,#fff,#eaf8ff 58%,#f7efff) !important;
    }
    .sh-title { color:#24658c !important;text-shadow:none !important; }
    .sh-card h2 { color:#328fc1 !important; }
    .sh-muted,.sh-card p { color:#71879a !important; }
    .sh-item,.sh-chat,.sh-code-panel {
      color:#294b64 !important;background:linear-gradient(135deg,#f5fbff,#eaf5fc) !important;
      border-color:#d5e9f5 !important;border-radius:13px !important;
    }
    .sh-row input,.sh-row select { color:#294b64 !important;background:#fff !important;border:1px solid #cfe5f2 !important;border-radius:12px !important; }
    #royalBoardGame {
      color:#29445c !important;
      background:radial-gradient(ellipse at 12% 0%,#fff,#edf8ff 58%,#f4efff) !important;
    }
    #royalBoardGame .rg-card {
      border:1px solid #d3e8f5 !important;border-radius:21px !important;
      background:linear-gradient(145deg,#fff,#f0f8ff) !important;
      box-shadow:0 12px 28px #518cb51c !important;
    }
    #royalBoardGame .rg-heading,#royalBoardGame .rg-brand { color:#245b80 !important; }
    #royalBoardGame .rg-sub,#royalBoardGame .rg-note,#royalBoardGame .rg-history { color:#71879a !important; }
    #royalBoardGame .rg-square.light { background:#f7fcff !important; }
    #royalBoardGame .rg-square.dark { background:#a9dafa !important; }
    #royalBoardGame .rg-square.selected { outline-color:#ffb7d8 !important; }
    #royalBoardGame .rg-cardface.red,#royalBoardGame .rg-color.red { background:#ff668b !important; }
    #royalBoardGame .rg-cardface.blue,#royalBoardGame .rg-color.blue { background:#48b7f2 !important; }
    #royalBoardGame .rg-cardface.green,#royalBoardGame .rg-color.green { background:#42c99c !important; }
    #royalBoardGame .rg-cardface.yellow,#royalBoardGame .rg-color.yellow { background:#ffd65c !important;color:#4b5360 !important; }
    #royalBoardGame .rg-cardface.wild { background:conic-gradient(#ff668b 0 25%,#48b7f2 0 50%,#42c99c 0 75%,#ffd65c 0) !important; }
    #introFlow { background:radial-gradient(ellipse at 50% 12%,#fff,#eff9ff 52%,#e7e1ff) !important;color:#29445c !important; }
    #introFlow:before,#introFlow:after { opacity:.5 !important;filter:blur(12px); }
    .intro-panel {
      color:#29445c !important;border:1px solid #d4eaf8 !important;border-radius:30px !important;
      background:linear-gradient(145deg,#fff,#f3faff 70%,#f0ebff) !important;
      box-shadow:0 24px 75px #4c8db52b,inset 0 1px #fff,0 0 0 7px #fff9 !important;
    }
    .intro-brand { color:#278ac0 !important;text-shadow:none !important; }
    .intro-kicker,.intro-panel p { color:#71899d !important; }
    .intro-mark { filter:drop-shadow(0 12px 18px #62bce944); }
    .intro-mark .bishop { color:#258fc9 !important; }
    .intro-mark .die { background:linear-gradient(145deg,#fff,#bce9ff) !important;color:#2177a8 !important; }
    #personalMusicPanel { color:#29445c !important;background:linear-gradient(145deg,#fff,#edf8ff) !important;border-color:#d3e8f5 !important;box-shadow:0 18px 50px #397ba333 !important; }
    .ra-confetti {
      position:absolute;z-index:12;left:var(--x);top:var(--y);width:9px;height:13px;
      border-radius:3px;background:var(--c);pointer-events:none;
      animation:raConfetti 850ms cubic-bezier(.15,.7,.25,1) forwards;
    }
    .ra-scene-glow { position:absolute;inset:12px;border-radius:20px;pointer-events:none;z-index:1;box-shadow:inset 0 0 40px #fff5; }
    @keyframes raGloss { 0%,62%{transform:translateX(-130%)}100%{transform:translateX(130%)} }
    @keyframes raRollPulse { 0%,100%{box-shadow:0 5px 0 #1876ba,0 10px 22px #45b5ee40}50%{box-shadow:0 5px 0 #1876ba,0 12px 30px #45b5ee75} }
    @keyframes raActive { 0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)} }
    @keyframes raConfetti { 0%{opacity:0;transform:translate(0,0) rotate(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot)) scale(.3)} }
    @media(max-width:650px) {
      .app { gap:9px !important; }
      .top { align-items:flex-start !important; }
      .actions button { min-height:38px !important; }
      .scene-frame { height:min(60vh,650px) !important;min-height:310px !important;border-width:5px !important; }
      #rollBtn { min-width:130px !important; }
      .modal { padding:20px !important; }
    }
    @media(prefers-reduced-motion:reduce) {
      *,*:before,*:after { animation-duration:.01ms !important;animation-iteration-count:1 !important;transition-duration:.01ms !important; }
    }
  `;

  function install() {
    if (!document.head || document.getElementById("royal-sparkle-theme")) return;
    const style = document.createElement("style");
    style.id = "royal-sparkle-theme";
    style.textContent = css;
    document.head.appendChild(style);

    const scene = document.querySelector(".scene-frame");
    if (scene && !scene.querySelector(".ra-scene-glow")) {
      const glow = document.createElement("span");
      glow.className = "ra-scene-glow";
      scene.appendChild(glow);
    }

    const palette = ["#56bdf4","#ff78b4","#9d8aff","#5bd9b2","#ffd65e"];
    function burst(target, count = 18) {
      if (!target || !target.getBoundingClientRect) return;
      const rect = target.getBoundingClientRect();
      const host = target.closest(".modal,.scene-frame,.intro-panel") || document.body;
      const hostRect = host.getBoundingClientRect();
      for (let i=0;i<count;i++) {
        const bit = document.createElement("i");
        bit.className = "ra-confetti";
        bit.style.setProperty("--x", (rect.left + rect.width/2 - hostRect.left) + "px");
        bit.style.setProperty("--y", (rect.top + rect.height/2 - hostRect.top) + "px");
        bit.style.setProperty("--dx", (Math.random()*180-90) + "px");
        bit.style.setProperty("--dy", (Math.random()*-150-25) + "px");
        bit.style.setProperty("--rot", (Math.random()*540-270) + "deg");
        bit.style.setProperty("--c", palette[i%palette.length]);
        host.appendChild(bit);
        bit.addEventListener("animationend",()=>bit.remove(),{once:true});
      }
    }

    document.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      if (button.id === "rollBtn" || button.id === "startBtn") burst(button, button.id === "rollBtn" ? 14 : 22);
      if (button.id === "rollBtn" && "vibrate" in navigator) {
        try { navigator.vibrate(18); } catch {}
      }
    }, true);

    const modal = document.getElementById("modal");
    if (modal && window.MutationObserver) {
      const observer = new MutationObserver(() => {
        const heading = modal.querySelector("h2");
        if (heading && /congrat|winner|victory|champion|won/i.test(heading.textContent)) burst(heading,34);
      });
      observer.observe(modal,{childList:true,subtree:true,characterData:true});
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",install,{once:true});
  else install();
})();
