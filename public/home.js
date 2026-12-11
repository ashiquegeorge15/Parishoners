// JP Nagar Mar Thoma Congregation: landing page motion & interactions.
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

  /* ───────── Text helpers ───────── */
  // Hero title → individual letters
  let ci = 0;
  const heroTitle = $(".hero-title");
  $$(".hero-title .hl").forEach((line) => {
    const txt = line.textContent.trim();
    line.textContent = "";
    [...txt].forEach((c) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = c === " " ? " " : c;
      s.style.setProperty("--i", ci++);
      line.appendChild(s);
    });
  });
  heroTitle.classList.add("is-split");

  // Section titles → masked words
  $$(".split").forEach((title) => {
    let wi = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
            const w = document.createElement("span");
            const inner = document.createElement("span");
            w.className = "w";
            inner.textContent = part;
            inner.style.setProperty("--wi", wi++);
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(title);
  });

  // Decoding text effect for eyebrows
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ✦+";
  function scramble(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = "1";
    const final = el.textContent;
    const queue = [...final].map((c, i) => ({ c, start: Math.floor(Math.random() * 10), end: 10 + Math.floor(Math.random() * 16) + i * 0.5 }));
    let frame = 0;
    (function tick() {
      let out = "", done = 0;
      queue.forEach((q) => {
        if (frame >= q.end || q.c === " " || q.c === "·") { done++; out += q.c; }
        else if (frame >= q.start) out += glyphs[(Math.random() * glyphs.length) | 0];
        else out += "·";
      });
      el.textContent = out;
      frame++;
      if (done < queue.length) requestAnimationFrame(tick);
      else el.textContent = final;
    })();
  }

  // Count-up numbers
  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    const target = parseFloat(el.dataset.count);
    if (reduce) { el.textContent = target; return; }
    const dur = 1800, t0 = performance.now();
    (function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ───────── Intro → hero entrance ───────── */
  const playIntro = !root.classList.contains("no-intro");
  if (playIntro) { try { sessionStorage.setItem("introSeen", "1"); } catch (e) {} }
  const introDelay = playIntro ? 2050 : 60;
  setTimeout(() => {
    root.classList.add("loaded");
    scramble($(".hero [data-scramble]"));
    // once the letters have landed, let them react to the pointer
    setTimeout(() => {
      heroTitle.classList.add("done");
      $$(".hero-title .ch").forEach((ch) =>
        ch.addEventListener("mouseenter", () => {
          ch.classList.remove("bump");
          void ch.offsetWidth;
          ch.classList.add("bump");
        })
      );
    }, 1300 + ci * 38);
  }, introDelay);

  /* ───────── Reveal on scroll (with stagger) ───────── */
  const groups = new Map();
  $$(".reveal").forEach((el) => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    el.dataset.delay = Math.min(i, 5) * 90;
  });
  const watched = $$(".reveal, .split, .img-reveal, [data-scramble]").filter((el) => !el.closest(".hero"));
  const show = (el) => {
    const d = +el.dataset.delay || 0;
    if (d && el.classList.contains("reveal")) {
      el.style.transitionDelay = d + "ms";
      setTimeout(() => (el.style.transitionDelay = ""), 1100 + d);
    }
    el.classList.add("is-visible");
    $$("[data-count]", el).forEach(countUp);
    if (el.matches("[data-scramble]")) setTimeout(() => scramble(el), d);
  };
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        show(e.target);
        io.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -10% 0px" }
    );
    watched.forEach((el) => io.observe(el));
  } else {
    watched.forEach(show);
  }

  /* ───────── Header, mobile menu, active link indicator ───────── */
  const header = $(".site-header");
  const toggle = $(".nav-toggle");
  const nav = $("#main-nav");
  const links = $$("ul a", nav);
  const indicator = $(".nav-indicator");

  const setMenu = (open) => {
    body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setMenu(!body.classList.contains("nav-open")));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  matchMedia("(min-width: 961px)").addEventListener("change", (e) => e.matches && setMenu(false));

  let current = null;
  const moveIndicator = (a) => {
    if (!indicator) return;
    if (!a) { indicator.style.opacity = 0; return; }
    indicator.style.opacity = 1;
    indicator.style.width = a.offsetWidth + "px";
    indicator.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const setCurrent = (a) => {
    current = a;
    links.forEach((l) => l.classList.toggle("is-current", l === a));
    moveIndicator(a);
  };
  links.forEach((a) => a.addEventListener("mouseenter", () => moveIndicator(a)));
  $("ul", nav).addEventListener("mouseleave", () => moveIndicator(current));
  addEventListener("resize", () => moveIndicator(current));

  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setCurrent(links.find((a) => a.getAttribute("href") === "#" + e.target.id) || null);
      }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    links.forEach((a) => { const s = $(a.getAttribute("href")); if (s) spy.observe(s); });
  }

  /* ───────── Scroll-driven effects (one rAF per frame) ───────── */
  const hero = $(".hero");
  const heroMedia = $(".hero-media");
  const heroInner = $(".hero-inner");
  const progress = $(".scroll-progress");
  const tlWrap = $(".timeline-wrap");
  const tlFill = $(".timeline-line span");
  const tlItems = $$(".timeline-item");
  const footer = $(".site-footer");
  const footerWord = $(".footer-word");
  const parallaxEls = $$("[data-parallax]");
  let ticking = false;
  let lastY = scrollY;
  let velocity = 0;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    const vh = innerHeight;
    header.classList.toggle("is-scrolled", y > 40);

    const max = root.scrollHeight - vh;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    const heroH = hero.offsetHeight;
    if (y < heroH * 0.6 && current) setCurrent(null);
    if (!reduce && y < heroH) {
      heroMedia.style.transform = `translateY(${y * 0.35}px)`;
      heroInner.style.transform = `translateY(${y * 0.12}px)`;
      heroInner.style.opacity = clamp(1 - y / (heroH * 0.85));
    }

    if (tlWrap) {
      const r = tlWrap.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.55));
      tlFill.style.transform = `scaleX(${p})`;
      tlItems.forEach((it) => it.classList.toggle("lit", it.getBoundingClientRect().top < vh * 0.7));
    }

    if (!reduce) {
      parallaxEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const offset = r.top + r.height / 2 - vh / 2;
        el.style.transform = `translateY(${offset * parseFloat(el.dataset.parallax)}px)`;
      });
      const fr = footer.getBoundingClientRect();
      if (fr.top < vh) {
        const t = clamp((vh - fr.top) / (vh + fr.height));
        footerWord.style.setProperty("--fx", `${(0.5 - t) * 260}px`);
      }
    }
  }
  addEventListener("scroll", () => {
    velocity = scrollY - lastY;
    lastY = scrollY;
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ───────── Hero slideshow ───────── */
  const slides = $$(".hero-slide");
  const dots = $$(".hero-dots button");
  let slide = 0, timer;
  const showSlide = (i) => {
    slides[slide].classList.remove("is-active");
    dots[slide].classList.remove("is-active");
    slide = (i + slides.length) % slides.length;
    slides[slide].classList.add("is-active");
    dots[slide].classList.add("is-active");
  };
  const startSlides = () => {
    if (reduce) return;
    clearInterval(timer);
    timer = setInterval(() => showSlide(slide + 1), 6000);
  };
  dots.forEach((dot, i) => dot.addEventListener("click", () => {
    dots[slide].classList.remove("is-active");
    void dot.offsetWidth; // restart the fill animation
    showSlide(i);
    startSlides();
  }));
  startSlides();

  /* ───────── Hero embers ("Lighted to Lighten") ───────── */
  const cv = $(".hero-embers");
  if (cv && !reduce) {
    const ctx = cv.getContext("2d");
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const sg = sprite.getContext("2d");
    const grad = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,236,190,1)");
    grad.addColorStop(0.25, "rgba(232,190,110,0.55)");
    grad.addColorStop(1, "rgba(201,161,74,0)");
    sg.fillStyle = grad;
    sg.fillRect(0, 0, 64, 64);

    let W = 0, H = 0, pts = [], running = true, t = 0;
    const mouse = { x: -9999, y: -9999 };
    const spawn = (anyY) => ({
      x: Math.random() * W,
      y: anyY ? Math.random() * H : H + 20,
      r: Math.random() * 2 + 0.6,
      vy: -(Math.random() * 0.45 + 0.15),
      sway: Math.random() * 0.6 + 0.2,
      phase: Math.random() * Math.PI * 2,
      tw: Math.random() * 0.04 + 0.01,
      a: Math.random() * 0.55 + 0.3,
    });
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.offsetWidth; H = cv.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(130, (W * H) / 9000));
      pts = Array.from({ length: n }, () => spawn(true));
    };
    const draw = () => {
      if (!running) return;
      t++;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const p of pts) {
        p.y += p.vy;
        p.x += Math.sin(t * 0.01 + p.phase) * p.sway * 0.3;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        let glow = 1;
        if (d < 150) {
          const f = 1 - d / 150;
          p.x += (dx / (d || 1)) * f * 1.4;
          p.y += (dy / (d || 1)) * f * 1.4;
          glow = 1 + f * 1.4;
        }
        if (p.y < -30 || p.x < -30 || p.x > W + 30) Object.assign(p, spawn(false));
        const fadeTop = clamp(p.y / (H * 0.35));
        const alpha = p.a * (0.6 + 0.4 * Math.sin(t * p.tw + p.phase)) * fadeTop * Math.min(glow, 1.8);
        const s = p.r * 9 * Math.min(glow, 1.4);
        ctx.globalAlpha = clamp(alpha);
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    size();
    draw();
    addEventListener("resize", size);
    hero.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => {
      const was = running;
      running = e.isIntersecting && !document.hidden;
      if (running && !was) draw();
    }).observe(hero);
  }

  /* ───────── Marquee tapes (speed up with scroll velocity) ───────── */
  const tracks = $$(".track");
  if (tracks.length && !reduce) {
    const state = tracks.map((track) => ({ track, html: track.innerHTML, w: 0, x: 0, speed: parseFloat(track.dataset.speed) || 0.5 }));
    // Repeat each track's content until it covers the tape twice over
    const measure = () => state.forEach((s) => {
      s.track.innerHTML = s.html;
      s.w = s.track.scrollWidth;
      const need = Math.ceil((s.track.parentElement.offsetWidth + s.w) / s.w);
      s.track.innerHTML = s.html.repeat(Math.max(need, 2));
      s.x = s.x % s.w;
    });
    measure();
    if (document.fonts) document.fonts.ready.then(measure);
    addEventListener("resize", measure);
    let boost = 0, visible = false;
    const loop = () => {
      if (!visible) return;
      boost += (Math.abs(velocity) * 0.25 - boost) * 0.08;
      velocity *= 0.9;
      state.forEach((s) => {
        s.x -= s.speed * (1 + boost);
        if (s.x <= -s.w) s.x += s.w;
        if (s.x > 0) s.x -= s.w;
        s.track.style.transform = `translate3d(${s.x}px,0,0)`;
      });
      requestAnimationFrame(loop);
    };
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) requestAnimationFrame(loop);
    }).observe($(".tapes"));
  }

  /* ───────── Pointer effects: spotlight, tilt, magnetic, glow ───────── */
  $$(".spot").forEach((el) =>
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", e.clientX - r.left + "px");
      el.style.setProperty("--my", e.clientY - r.top + "px");
    })
  );

  if (finePointer && !reduce) {
    $$(".tilt").forEach((el) => {
      const max = el.classList.contains("bento-lg") ? 3 : 6;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = "transform .12s linear, box-shadow .4s";
        el.style.transform = `perspective(1000px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateY(-6px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transition = ""; el.style.transform = ""; });
    });

    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });

    const band = $(".band"), bandGlow = $(".band-glow");
    band.addEventListener("pointermove", (e) => {
      const r = band.getBoundingClientRect();
      bandGlow.style.setProperty("--gx", e.clientX - r.left + "px");
      bandGlow.style.setProperty("--gy", e.clientY - r.top + "px");
    });
  }

  /* ───────── Custom cursor ───────── */
  if (finePointer) {
    root.classList.add("has-cursor");
    const dot = $(".cursor-dot"), ring = $(".cursor-ring"), label = $(".cursor-ring span");
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
    });
    (function follow() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(follow);
    })();
    document.addEventListener("pointerover", (e) => {
      const lab = e.target.closest("[data-cursor]");
      const hot = e.target.closest("a, button, .bento-card, .leader, .timeline-item, .hero-title .ch");
      ring.classList.toggle("label", !!lab);
      ring.classList.toggle("hover", !lab && !!hot);
      label.textContent = lab ? lab.dataset.cursor : "";
    });
    document.addEventListener("mouseleave", () => root.classList.add("cursor-hidden"));
    document.addEventListener("mouseenter", () => root.classList.remove("cursor-hidden"));
    const map = $(".map-frame");
    map.addEventListener("mouseenter", () => root.classList.add("cursor-hidden"));
    map.addEventListener("mouseleave", () => root.classList.remove("cursor-hidden"));
  }

  /* ───────── Gallery lightbox ───────── */
  const items = $$(".gallery-item");
  const box = $("#lightbox");
  if (box && typeof box.showModal === "function") {
    const img = $("img", box), cap = $("figcaption", box);
    let idx = 0;
    const open = (i) => {
      idx = (i + items.length) % items.length;
      const src = $("img", items[idx]);
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = items[idx].dataset.caption || src.alt;
      // replay the zoom animation on every change
      img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
      if (!box.open) {
        root.classList.remove("has-cursor"); // custom cursor sits below the dialog layer
        box.showModal();
      }
    };
    items.forEach((item, i) => item.addEventListener("click", () => open(i)));
    $(".prev", box).addEventListener("click", () => open(idx - 1));
    $(".next", box).addEventListener("click", () => open(idx + 1));
    $(".lightbox-close", box).addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") open(idx - 1);
      if (e.key === "ArrowRight") open(idx + 1);
    });
    box.addEventListener("close", () => { if (finePointer) root.classList.add("has-cursor"); });
  }

  /* ───────── Footer year ───────── */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
