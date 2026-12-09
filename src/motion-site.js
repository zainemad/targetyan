/*
 * Targetyan — shared animation layer (built with Motion, https://motion.dev)
 *
 * Source file. The browser loads the built copy at assets/motion-site.js.
 * Rebuild after editing:
 *   npm i motion@11.18.2 esbuild
 *   npx esbuild src/motion-site.js --bundle --minify --format=iife --target=es2020 --outfile=assets/motion-site.js
 *
 * Page switches (set on <html>):  data-desktop  -> custom cursor + card tilt
 */
import { animate, inView, scroll, stagger } from "motion";

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = [0.16, 1, 0.3, 1];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const clear = (el) => {
  el.style.removeProperty("opacity");
  el.style.removeProperty("transform");
};

window.__tgMotion = true; // tells the page the script loaded (see no-motion fallback)

/* ---------- scroll reveal ---------- */
const revealed = new WeakSet();
const settle = (el) => {
  el.classList.add("on");
  clear(el);
};

function reveal(els, { y = 26, gap = 0.09, each } = {}) {
  els = els.filter((e) => !revealed.has(e));
  if (!els.length) return;
  els.forEach((e) => revealed.add(e));
  els.forEach((e, i) => each && each(e, reduce ? 0 : i * gap));
  if (reduce) return els.forEach(settle);
  animate(els, { opacity: [0, 1], y: [y, 0] }, { duration: 0.85, ease: EASE, delay: stagger(gap) }).then(() =>
    els.forEach(settle)
  );
}

/* ---------- per-element extras that run when an element is revealed ---------- */
function countUp(el, delay = 0) {
  const end = +String(el.dataset.count ?? el.textContent).replace(/[^\d.]/g, "");
  const suffix = el.dataset.suffix || "";
  if (reduce || !end) return void (el.textContent = fmt(end) + suffix);
  animate(0, end, {
    duration: 1.5,
    delay,
    ease: EASE,
    onUpdate: (v) => (el.textContent = fmt(v) + suffix),
  });
}

// SVG parts are driven with the Web Animations API directly: unlike attribute writes,
// a running animation always beats the stylesheet's "hidden until drawn" start state.
const waOpts = (o) => ({ fill: "both", ...o });

function drawChart(card, delay = 0) {
  const line = $(".cl", card);
  const area = $(".ca", card);
  const dot = $(".cd", card);
  if (!line || reduce) return;
  const after = card.classList.contains("is-after");
  const d = delay * 1000;
  line.animate({ strokeDashoffset: [1, 0] }, waOpts({ duration: after ? 2000 : 1400, delay: d + 200, easing: "cubic-bezier(.45,0,.2,1)" }));
  if (area) area.animate({ opacity: [0, 1] }, waOpts({ duration: 1000, delay: d + (after ? 1200 : 900), easing: "ease-out" }));
  if (dot)
    dot.animate(
      { opacity: [0, 1], transform: ["scale(0)", "scale(1)"] },
      waOpts({ duration: 600, delay: d + (after ? 2000 : 1400), easing: "cubic-bezier(.34,1.56,.64,1)" })
    );
  card.dataset.drawn = "1";
}

function extras(el, delay) {
  if (el.matches(".stats")) {
    $$(".stat", el).forEach((s) => {
      if (!reduce) animate(s, { opacity: [0, 1], y: [18, 0] }, { duration: 0.7, delay: delay + 0.1 + $$(".stat", el).indexOf(s) * 0.1, ease: EASE });
    });
  }
  // any revealed block can hold count-up numbers (stats strip, founder facts, ...)
  $$(".stat-n[data-count]", el).forEach((n) => countUp(n, delay + 0.2));
  
  if (el.matches(".feat-row")) {
    const p = $(".feat-chk polyline", el);
    if (p && !reduce) p.animate({ strokeDashoffset: [1, 0] }, waOpts({ duration: 500, delay: delay * 1000 + 300, easing: "ease-out" }));
  }
  if (el.matches(".chart-card")) drawChart(el, delay);
  if (el.matches(".sec-h") && !reduce) maskReveal(el);
  if (el.matches(".svc-card, .team-card, .proc-card, .f-card")) cardInner(el, delay);
  if (el.matches(".pkg-bleed")) pkgImage(el);
}

/* heading rises out of a mask (clip-path keeps gradient text intact) */
function maskReveal(el) {
  animate(el, { clipPath: ["inset(0 0 100% 0)", "inset(-10% -2% -20% -2%)"] }, { duration: 0.95, ease: EASE }).then(() =>
    setTimeout(() => el.style.removeProperty("clip-path"), 120)
  );
}

/* card contents settle in one after another; the icon pops with a spring */
function cardInner(card, delay = 0) {
  if (reduce) return;
  const parts = $$(".svc-no, .svc-ico, .svc-t, .svc-d, .svc-badge, .t-photo, .t-avatar, .t-name, .t-role, .t-bio, .t-ig, .t-more, .proc-n, .proc-t, .proc-d, .no, h3, p", card).filter((n, i, a) => a.indexOf(n) === i);
  const base = delay + 0.18;
  animate(parts, { opacity: [0, 1], y: [16, 0] }, { duration: 0.7, ease: EASE, delay: stagger(0.055, { startDelay: base }) }).then(() =>
    parts.forEach(clear)
  );
  const ico = $(".svc-ico", card);
  if (ico) animate(ico, { scale: [0.55, 1], rotate: [-12, 0] }, { type: "spring", stiffness: 260, damping: 15, delay: base + 0.05 }).then(() => ico.style.removeProperty("transform"));
}

/* package cover: eases in, then drifts slowly against the scroll */
function pkgImage(wrap) {
  const vis = $(".pkg-visual", wrap);
  const img = $(".pkg-visual img", wrap);
  if (!vis || !img) return;
  animate(vis, { scale: [0.94, 1] }, { duration: 1.1, ease: EASE });
  const pic = img.parentElement;
  if (pic) Object.assign(pic.style, { overflow: "hidden", borderRadius: "15px", display: "block" });
  scroll(animate(img, { scale: [1.14, 1.02], y: ["-3%", "3%"] }, { ease: "linear" }), { target: vis, offset: ["start end", "end start"] });
}

function initReveal() {
  // check-mark strokes start hidden, then draw in
  $$(".feat-chk polyline").forEach((p) => p.setAttribute("pathLength", "1"));

  // Grids reveal their cards together as a stagger; everything else on its own.
  const grouped = new Set();
  $$(".svc-grid, .team-grid, .proc-grid, .charts-grid").forEach((grid) => {
    const kids = $$(":scope > .fi", grid);
    kids.forEach((k) => grouped.add(k));
    inView(grid, () => void reveal(kids, { gap: 0.1, each: extras }), { amount: 0.12 });
  });
  $$(".fi")
    .filter((el) => !grouped.has(el))
    .forEach((el) => inView(el, () => void reveal([el], { each: extras }), { amount: 0.15, margin: "0px 0px -6% 0px" }));

  // pulse on the "After" chart's end point, only while on screen
  $$(".chart-card").forEach((card) => {
    const ring = $(".cr", card);
    if (!ring || reduce) return;
    inView(
      card,
      () => {
        const p = ring.animate(
          { transform: ["scale(1)", "scale(2.6)"], opacity: [0.55, 0] },
          { duration: 1800, iterations: Infinity, easing: "ease-out", delay: card.dataset.drawn ? 0 : 2600 }
        );
        return () => p.cancel();
      },
      { amount: 0.3 }
    );
  });
}

/* ---------- hero ---------- */
function initHero() {
  const hero = $(".hero");
  const kids = $$(".hero-content > *");
  const done = (el) => {
    el.classList.add("on");
    clear(el);
  };
  if (reduce) kids.forEach(done);
  else if (kids.length) {
    animate(kids, { opacity: [0, 1], y: [34, 0] }, { duration: 1, ease: EASE, delay: stagger(0.12, { startDelay: 0.08 }) }).then(() => {
      kids.forEach(done);
      const pill = $(".hero-pill");
      if (pill) animate(pill, { y: [0, -6, 0] }, { duration: 4.5, repeat: Infinity, ease: "easeInOut" });
    });
  }

  // hero copy lifts and fades as you scroll away
  const copy = $(".hero-content");
  if (copy && hero && !reduce)
    scroll(animate(copy, { opacity: [1, 0], y: [0, -70] }, { ease: "linear" }), { target: hero, offset: ["start start", "55% start"] });

  // gentle parallax on the banner, driven by scroll (runs off the main thread where supported)
  const banner = $(".hero-banner") || $(".hero-bg");
  if (banner && hero && !reduce) {
    const dist = Math.round(hero.offsetHeight * 0.14);
    scroll(animate(banner, { y: [0, dist], scale: [1.06, 1.1] }, { ease: "linear" }), {
      target: hero,
      offset: ["start start", "end start"],
    });
  }
}

/* ---------- chrome: progress bar, nav, back-to-top ---------- */
function initChrome() {
  const bar = $("#scroll-bar");
  if (bar) scroll(animate(bar, { scaleX: [0, 1] }, { ease: "linear" }));
  const nav = $("nav");
  const top = $("#scroll-top");
  scroll((_, { y }) => {
    if (nav) nav.classList.toggle("scrolled", y.current > 24);
    if (top) top.classList.toggle("visible", y.current > 300);
  });
}

/* ---------- nav: a single spring-driven indicator follows the section in view ---------- */
function initNavIndicator() {
  const list = $(".nav-links");
  if (!list || reduce) return;
  const links = $$("a[href^='#']", list)
    .map((a) => ({ a, sec: $(a.getAttribute("href")) }))
    .filter((l) => l.sec);
  if (!links.length) return;
  const ind = document.createElement("span");
  ind.className = "nav-ind";
  ind.setAttribute("aria-hidden", "true");
  list.append(ind);
  let current = null, shown = false;
  const move = (l) => {
    const x = l.a.offsetLeft, w = l.a.offsetWidth;
    if (!shown) {
      Object.assign(ind.style, { width: w + "px", transform: `translateX(${x}px)` });
      animate(ind, { opacity: [0, 1] }, { duration: 0.4 });
      shown = true;
    } else animate(ind, { x, width: w }, { type: "spring", stiffness: 380, damping: 32 });
  };
  const hide = () => {
    if (shown) animate(ind, { opacity: 0 }, { duration: 0.25 });
    shown = false;
  };
  const pick = () => {
    const line = innerHeight * 0.38;
    let hit = null;
    for (const l of links) {
      const r = l.sec.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) hit = l;
    }
    if (hit === current) return;
    links.forEach((l) => l.a.classList.toggle("is-active", l === hit));
    current = hit;
    hit ? move(hit) : hide();
  };
  scroll(pick);
  addEventListener("resize", () => { shown = false; current = null; pick(); }, { passive: true });
  pick();
}

/* ---------- desktop only: card tilt + custom cursor ---------- */
function initDesktop() {
  if (!root.hasAttribute("data-desktop") || !matchMedia("(pointer: fine)").matches || reduce) return;

  $$(".svc-card, .team-card, .proc-card").forEach((card) => {
    let raf = 0;
    card.addEventListener("mouseenter", () => {
      card.style.transformStyle = "preserve-3d";
      card.style.willChange = "transform";
    });
    card.addEventListener("mousemove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `translateY(-6px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg)`;
      });
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
      card.style.willChange = "";
    });
  });

  root.classList.add("has-cursor");
  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  ring.innerHTML = "<i></i><i></i><i></i><i></i>";
  document.body.append(dot, ring);

  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, running = false;
  const loop = () => {
    rx += (mx - rx) * 0.45;
    ry += (my - ry) * 0.45;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
    if (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) requestAnimationFrame(loop);
    else running = false; // settled: stop burning frames
  };
  addEventListener(
    "mousemove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    },
    { passive: true }
  );
  addEventListener("mousedown", () => ring.classList.add("down"));
  addEventListener("mouseup", () => ring.classList.remove("down"));
  document.addEventListener("mouseleave", () => (dot.style.opacity = ring.style.opacity = "0"));
  document.addEventListener("mouseenter", () => (dot.style.opacity = ring.style.opacity = "1"));

  const hoverSel = "a, button, .svc-card, .team-card, .proc-card, .plat, .t-ig, .stat, input, textarea, [role='button']";
  document.addEventListener("mouseover", (e) => {
    if (e.target.closest(hoverSel)) dot.classList.add("hov"), ring.classList.add("hov");
  });
  document.addEventListener("mouseout", (e) => {
    if (e.target.closest(hoverSel)) dot.classList.remove("hov"), ring.classList.remove("hov");
  });
}

/* ---------- newsletter form ---------- */
function initNewsletter() {
  const form = $("#nl-form");
  if (!form) return;
  const input = form.elements.email;
  const btn = $("button[type=submit]", form);
  const msg = $("#nl-msg");
  const t = form.dataset;

  const say = (text, kind = "") => {
    msg.textContent = text;
    msg.className = "nl-msg " + kind;
    if (text && !reduce) animate(msg, { opacity: [0, 1], y: [8, 0] }, { duration: 0.4, ease: EASE });
  };
  const success = async () => {
    input.value = "";
    if (!reduce) await animate(form, { opacity: [1, 0], y: [0, -10] }, { duration: 0.3 }).finished;
    form.hidden = true;
    say(t.ok, "ok");
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      say(t.invalid, "err");
      input.focus();
      if (!reduce) animate(form, { x: [0, -8, 8, -6, 6, 0] }, { duration: 0.4 });
      return;
    }
    if (form.elements._honey && form.elements._honey.value) return success(); // bot: pretend it worked
    btn.disabled = true;
    say(t.sending);
    try {
      const res = await fetch(t.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          _subject: t.subject,
          _template: "table",
          _captcha: "false",
          offer: "10% discount",
          page: location.pathname,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false || data.success === "false") throw new Error("rejected");
      await success();
    } catch {
      btn.disabled = false;
      say(t.err, "err");
    }
  });
}

/* ---------- go ---------- */
initChrome();
initHero();
initReveal();
initNavIndicator();
initDesktop();
initNewsletter();
