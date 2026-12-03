/* ============================================================
   SKULL 3D: a pop-up viewer for the lab's micro-CT skull models.
   Used by Skull Detective (both editions) and the Anatomy Lab.

     Skull3D.open({ src: "assets/skull-3d/fisher-skull.glb",
                    title: "Skull B", img: "fallback.webp", alt: "..." })

   Kids drag to turn the skull, pinch or scroll to zoom, and tap
   "Side view" to put it back. The 3D viewer (Google's <model-viewer>)
   loads only the first time it is opened. If it can't load (no
   internet), the flat picture in `img` shows instead.

   Models: assets/skull-3d/*.glb, made from the lab's scans reduced
   to about 50,000 triangles, in meters, snout pointing left (-x),
   top of the skull up (+y). Cranium only (no lower jaw).
   ============================================================ */
window.Skull3D = (function () {
  const MV = "https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
  let loading = null, box = null, lastFocus = null;

  function loadViewer() {
    if (window.customElements && customElements.get("model-viewer")) return Promise.resolve(true);
    if (loading) return loading;
    loading = new Promise(res => {
      const s = document.createElement("script");
      s.type = "module"; s.src = MV;
      s.onerror = () => { loading = null; res(false); };
      document.head.appendChild(s);
      customElements.whenDefined("model-viewer").then(() => res(true));
      setTimeout(() => res(!!customElements.get("model-viewer")), 10000);
    });
    return loading;
  }

  function css() {
    if (document.getElementById("s3d-css")) return;
    const st = document.createElement("style"); st.id = "s3d-css";
    st.textContent = `
.s3d{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:12px;background:rgba(11,10,16,.72)}
.s3d[hidden]{display:none}
.s3d-card{width:min(100%,46rem);max-height:100%;display:grid;grid-template-rows:auto 1fr auto;gap:8px;background:#fbf8f1;color:#2a2233;border:3px solid #2a2233;border-radius:18px;padding:12px;box-shadow:0 6px 0 #2a2233;font-family:inherit}
.s3d-card h3{margin:0;font-size:1.15rem;line-height:1.2}
.s3d-stage{position:relative;height:min(62vh,26rem);min-height:14rem;border-radius:12px;background:radial-gradient(circle at 50% 40%,#2b3a5c,#141b2e);overflow:hidden}
.s3d-stage model-viewer{width:100%;height:100%;--poster-color:transparent;--progress-bar-color:#2ed3c6}
.s3d-stage img{width:100%;height:100%;object-fit:contain;padding:12px;box-sizing:border-box}
.s3d-msg{position:absolute;left:0;right:0;bottom:8px;text-align:center;color:#e9f6ff;font-size:.9rem;padding:0 10px;pointer-events:none}
.s3d-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.s3d-row p{margin:0;font-size:.9rem;flex:1 1 14rem}
.s3d-row span{display:flex;gap:8px}
.s3d-row button{font:inherit;font-weight:700;border:2.5px solid #2a2233;border-radius:12px;background:#fff;color:#2a2233;padding:8px 14px;box-shadow:0 3px 0 #2a2233;cursor:pointer;min-height:44px}
.s3d-row button.s3d-x{background:#2ed3c6;color:#10302d}
.s3d-row button:active{transform:translateY(2px);box-shadow:0 1px 0 #2a2233}
.s3d-btn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-weight:700;font-size:.95rem;border:2.5px solid #2a2233;border-radius:999px;background:#fff;color:#2a2233;padding:6px 12px;box-shadow:0 3px 0 #2a2233;cursor:pointer;min-height:40px}
.s3d-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #2a2233}
.s3d-btn svg{width:20px;height:20px}`;
    document.head.appendChild(st);
  }

  // Little "turn" icon for buttons that open the viewer.
  const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 4 0 0 0 16 2.5"/><path d="M21 12a9 4 0 0 0-16-2.5"/><path d="M17 16.5l2-2-2.6-1"/><path d="M7 7.5l-2 2 2.6 1"/></svg>`;
  const button = (label = "Turn it in 3D", attrs = "") => (css(), `<button type="button" class="s3d-btn"${attrs}>${ICON}<span>${label}</span></button>`);

  function close() {
    if (!box) return;
    box.hidden = true; box.querySelector(".s3d-stage").innerHTML = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function open(o) {
    css(); lastFocus = document.activeElement;
    if (!box) {
      box = document.createElement("div"); box.className = "s3d"; box.hidden = true;
      box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "s3d-t");
      box.innerHTML = `<div class="s3d-card"><h3 id="s3d-t"></h3><div class="s3d-stage"></div>
        <div class="s3d-row"><p class="s3d-how"></p><span><button type="button" class="s3d-reset">Side view</button><button type="button" class="s3d-x">Close</button></span></div></div>`;
      document.body.appendChild(box);
      box.addEventListener("click", e => { if (e.target === box || e.target.closest(".s3d-x")) close(); });
      box.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
      box.querySelector(".s3d-reset").addEventListener("click", () => {
        const mv = box.querySelector("model-viewer"); if (!mv) return;
        mv.cameraOrbit = "0deg 90deg auto"; mv.fieldOfView = "auto"; mv.cameraTarget = "auto";
      });
    }
    const stage = box.querySelector(".s3d-stage"), how = box.querySelector(".s3d-how"), reset = box.querySelector(".s3d-reset");
    box.querySelector("#s3d-t").textContent = o.title || "Turn the CT-scanned skull";
    const flat = msg => {
      reset.hidden = true; how.textContent = "";
      stage.innerHTML = (o.img ? `<img alt="">` : "") + `<p class="s3d-msg">${msg}</p>`;
      const im = stage.querySelector("img"); if (im) { im.src = o.img; im.alt = o.alt || ""; }
    };
    flat("Loading the 3D skull...");
    box.hidden = false; box.querySelector(".s3d-x").focus({ preventScroll: true });
    loadViewer().then(ok => {
      if (box.hidden) return;
      if (!ok) { flat("The 3D skull needs an internet connection. Here is the flat picture."); return; }
      const mv = document.createElement("model-viewer");
      mv.setAttribute("src", o.src);
      mv.setAttribute("alt", o.alt || "3D model of a skull from a micro-CT scan");
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("touch-action", "pan-y");
      mv.setAttribute("camera-orbit", "0deg 90deg auto");
      mv.setAttribute("min-camera-orbit", "auto auto auto");
      mv.setAttribute("interaction-prompt", "auto");
      mv.setAttribute("shadow-intensity", "0.6");
      mv.setAttribute("exposure", "0.9");
      mv.addEventListener("error", () => flat("Sorry, the 3D skull didn't load. Here is the flat picture."));
      stage.innerHTML = ""; stage.appendChild(mv);
      reset.hidden = false;
      how.textContent = "Drag to turn the skull. Pinch or scroll to zoom in. Turn it over to see the teeth from below.";
    });
  }

  return { open, close, button, ICON };
})();
