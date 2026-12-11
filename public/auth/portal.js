/* Member Portal shell: sidebar, top bar, mobile tab bar, user chip and motion.
   Loaded as a classic script at the end of <body>, BEFORE each page's own script,
   so elements like #logoutBtn exist when the page script binds to them. */
(function () {
  "use strict";
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var DEFAULT_AVATAR = "../img/icon/defaultPic.png";
  root.classList.add("js");

  var ADMIN = document.body.getAttribute("data-portal") === "admin";
  var NAV = ADMIN ? [
    { group: "Overview", items: [{ key: "dashboard", href: "index.html", icon: "fa-gauge-high", label: "Dashboard" }] },
    {
      group: "People",
      items: [
        { key: "members", href: "add-member.html", icon: "fa-users", label: "Members" },
        { key: "access", href: "access.html", icon: "fa-user-check", label: "Access requests" },
        { key: "dues", href: "dues.html", icon: "fa-wallet", label: "Dues" },
      ],
    },
    {
      group: "Content",
      items: [
        { key: "announcements", href: "announcements.html", icon: "fa-bullhorn", label: "Announcements" },
        { key: "events", href: "events.html", icon: "fa-calendar-days", label: "Events" },
        { key: "gallery", href: "gallery.html", icon: "fa-images", label: "Gallery" },
      ],
    },
    { group: "Account", items: [{ key: "profile", href: "profile.html", icon: "fa-user-shield", label: "Profile" }] },
  ] : [
    { group: "Overview", items: [{ key: "dashboard", href: "index.html", icon: "fa-house", label: "Dashboard" }] },
    {
      group: "Community",
      items: [
        { key: "announcements", href: "announcements.html", icon: "fa-bullhorn", label: "Announcements" },
        { key: "events", href: "events.html", icon: "fa-calendar-days", label: "Events" },
        { key: "gallery", href: "gallery.html", icon: "fa-images", label: "Gallery" },
        { key: "members", href: "member.html", icon: "fa-users", label: "Members" },
      ],
    },
    {
      group: "Personal",
      items: [
        { key: "dues", href: "dues.html", icon: "fa-wallet", label: "Dues" },
        { key: "profile", href: "profile.html", icon: "fa-user", label: "Profile" },
      ],
    },
  ];
  var TABS = ADMIN ? ["dashboard", "members", "access", "announcements", "events"] : ["dashboard", "announcements", "events", "dues", "profile"];
  var TAB_LABELS = ADMIN ? { access: "Requests", announcements: "News" } : { announcements: "News" };
  var PORTAL_NAME = ADMIN ? "Admin Console" : "Member Portal";
  var page = body.getAttribute("data-page") || "";
  var allItems = [];
  NAV.forEach(function (g) { allItems = allItems.concat(g.items); });
  var current = allItems.filter(function (i) { return i.key === page; })[0];

  function el(html) {
    var t = doc.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ───────── Build the shell ───────── */
  var app = doc.querySelector(".p-app");
  var main = doc.querySelector(".p-main");
  if (!app || !main) return;

  var navHtml = NAV.map(function (g) {
    return (
      '<ul class="p-nav-group"><li><span class="p-nav-label">' + g.group + "</span></li>" +
      g.items.map(function (i) {
        return '<li><a href="' + i.href + '" data-key="' + i.key + '"' + (i.key === page ? ' class="active" aria-current="page"' : "") +
          '><i class="fas ' + i.icon + '"></i><span>' + i.label + "</span></a></li>";
      }).join("") + "</ul>"
    );
  }).join("");

  var sidebar = el(
    '<aside class="p-sidebar" id="sidebar" aria-label="Portal navigation">' +
      '<a class="p-brand" href="index.html"><img src="../img/logo/marthoma-seeklogo.svg" alt="" width="42" height="42">' +
      "<span><strong>JP Nagar</strong><small>" + PORTAL_NAME + "</small></span></a>" +
      '<nav class="p-nav"><span class="p-nav-hover" aria-hidden="true"></span><span class="p-nav-pill" aria-hidden="true"></span>' + navHtml + "</nav>" +
      '<div class="p-side-foot">' +
        '<div class="p-side-user"><img data-user-avatar src="' + DEFAULT_AVATAR + '" alt="">' +
        '<div><strong data-user-name>' + (ADMIN ? "Administrator" : "Parish Member") + '</strong><small data-user-role>' + (ADMIN ? "Administrator" : "Member") + '</small></div></div>' +
        '<div class="p-side-links"><a href="../index.html" title="Back to the church website"><i class="fas fa-globe"></i> Website</a>' +
        '<a href="#" id="logoutBtn"><i class="fas fa-arrow-right-from-bracket"></i> Logout</a></div>' +
      "</div>" +
    "</aside>"
  );
  var overlay = el('<div class="p-overlay" aria-hidden="true"></div>');

  var topbar = el(
    '<header class="p-topbar">' +
      '<button class="p-burger" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false"><i class="fas fa-bars"></i></button>' +
      '<div class="p-crumb"><span>' + PORTAL_NAME + '</span><i class="fas fa-chevron-right" style="font-size:.6rem"></i><b>' + esc(current ? current.label : doc.title) + "</b></div>" +
      '<div class="p-top-right">' +
        '<span class="p-chip p-countdown" title="Next Sunday worship"><span class="dot"></span><span data-countdown>Sunday worship</span></span>' +
        '<div class="p-user">' +
          '<button class="p-user-btn" type="button" aria-haspopup="true" aria-expanded="false"><img data-user-avatar src="' + DEFAULT_AVATAR + '" alt=""><span data-user-first>Member</span><i class="fas fa-chevron-down"></i></button>' +
          '<div class="p-user-menu" role="menu">' +
            '<a href="profile.html" role="menuitem"><i class="fas fa-user-circle"></i> My profile</a>' +
            (ADMIN
              ? '<a href="access.html" role="menuitem"><i class="fas fa-user-check"></i> Access requests</a>'
              : '<a href="dues.html" role="menuitem"><i class="fas fa-wallet"></i> My dues</a>') +
            '<a href="../index.html" role="menuitem"><i class="fas fa-globe"></i> Church website</a><hr>' +
            '<a href="#" class="danger" data-logout role="menuitem"><i class="fas fa-arrow-right-from-bracket"></i> Logout</a>' +
          "</div>" +
        "</div>" +
      "</div>" +
    "</header>"
  );

  var tabbar = el(
    '<nav class="p-tabbar" aria-label="Quick navigation">' +
      TABS.map(function (k) {
        var i = allItems.filter(function (x) { return x.key === k; })[0];
        return '<a href="' + i.href + '"' + (k === page ? ' class="active" aria-current="page"' : "") + '><i class="fas ' + i.icon + '"></i><span>' + (TAB_LABELS[k] || i.label) + "</span></a>";
      }).join("") +
    "</nav>"
  );

  app.insertBefore(sidebar, main);
  app.insertBefore(overlay, main);
  main.insertBefore(topbar, main.firstChild);
  body.appendChild(tabbar);

  /* ───────── Sidebar pill indicator ───────── */
  var navEl = sidebar.querySelector(".p-nav");
  var pill = navEl.querySelector(".p-nav-pill");
  var hover = navEl.querySelector(".p-nav-hover");
  var activeLink = navEl.querySelector("a.active");
  function place(ind, a) {
    if (!a) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.height = a.offsetHeight + "px";
    ind.style.transform = "translateY(" + (a.getBoundingClientRect().top - navEl.getBoundingClientRect().top) + "px)";
  }
  function placeAll() { place(pill, activeLink); }
  if (!activeLink) pill.style.opacity = 0;
  requestAnimationFrame(placeAll);
  window.addEventListener("resize", placeAll);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(placeAll);
  navEl.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("mouseenter", function () { if (a !== activeLink) place(hover, a); else hover.style.opacity = 0; });
  });
  navEl.addEventListener("mouseleave", function () { hover.style.opacity = 0; });

  /* ───────── Mobile drawer ───────── */
  var burger = topbar.querySelector(".p-burger");
  function setNav(open) {
    body.classList.toggle("p-nav-open", open);
    burger.setAttribute("aria-expanded", String(open));
    if (open) setTimeout(placeAll, 50);
  }
  burger.addEventListener("click", function () { setNav(!body.classList.contains("p-nav-open")); });
  overlay.addEventListener("click", function () { setNav(false); });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setNav(false); userBox.classList.remove("open"); }
  });

  /* ───────── Top bar: scroll state + user menu ───────── */
  window.addEventListener("scroll", function () { topbar.classList.toggle("is-scrolled", window.scrollY > 8); }, { passive: true });
  var userBox = topbar.querySelector(".p-user");
  var userBtn = userBox.querySelector(".p-user-btn");
  userBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = !userBox.classList.contains("open");
    userBox.classList.toggle("open", open);
    userBtn.setAttribute("aria-expanded", String(open));
  });
  doc.addEventListener("click", function () { userBox.classList.remove("open"); userBtn.setAttribute("aria-expanded", "false"); });
  topbar.querySelector("[data-logout]").addEventListener("click", function (e) {
    e.preventDefault();
    var btn = doc.getElementById("logoutBtn");
    if (btn) btn.click();
  });

  /* ───────── Sunday worship countdown ───────── */
  var cd = topbar.querySelector("[data-countdown]");
  function tickCountdown() {
    if (!cd) return;
    var now = new Date();
    var next = new Date(now);
    next.setHours(8, 30, 0, 0);
    var add = (7 - now.getDay()) % 7;
    if (add === 0 && now > next) {
      // during/after today's service
      var end = new Date(next.getTime() + 2 * 3600 * 1000);
      if (now < end) { cd.textContent = "Worship is on now"; return; }
      add = 7;
    }
    next.setDate(now.getDate() + add);
    var mins = Math.max(0, Math.round((next - now) / 60000));
    var d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    cd.textContent = "Worship in " + (d ? d + "d " : "") + (d || h ? h + "h " : "") + m + "m";
    // Large countdown boxes (dashboard)
    [["d", d], ["h", h], ["m", m]].forEach(function (pair) {
      doc.querySelectorAll('[data-cd="' + pair[0] + '"]').forEach(function (n) {
        var v = String(pair[1]).padStart(2, "0");
        if (n.textContent !== v) {
          n.textContent = v;
          n.classList.remove("flip"); void n.offsetWidth; n.classList.add("flip");
        }
      });
    });
  }
  tickCountdown();
  setInterval(tickCountdown, 30000);

  /* ───────── User identity (cached between pages) ───────── */
  function applyUser(u) {
    if (!u) return;
    var name = u.name || "Parish Member";
    doc.querySelectorAll("[data-user-name]").forEach(function (n) { n.textContent = name; });
    doc.querySelectorAll("[data-user-first]").forEach(function (n) { n.textContent = name.split(" ")[0]; });
    doc.querySelectorAll("[data-user-role]").forEach(function (n) { n.textContent = u.role || (ADMIN ? "Administrator" : "Member"); });
    if (u.photo) doc.querySelectorAll("[data-user-avatar]").forEach(function (img) { img.src = u.photo; });
  }
  var cached = null;
  var STORE_KEY = ADMIN ? "adminUser" : "portalUser";
  try { cached = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null"); } catch (e) {}
  applyUser(cached);

  /* ───────── Text helpers & reveal ───────── */
  function splitWords(title) {
    if (title.dataset.split) return;
    title.dataset.split = "1";
    var wi = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(" ")); return; }
            var w = doc.createElement("span"), s = doc.createElement("span");
            w.className = "w"; s.textContent = part; s.style.setProperty("--wi", wi++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(title);
  }
  doc.querySelectorAll(".p-split").forEach(splitWords);

  var io = ("IntersectionObserver" in window && !reduce)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -6% 0px" })
    : null;
  function reveal(scope) {
    var groups = new Map();
    (scope || doc).querySelectorAll(".p-reveal:not(.is-in), .p-split:not(.is-in)").forEach(function (n) {
      var p = n.parentElement, i = groups.get(p) || 0;
      groups.set(p, i + 1);
      n.style.setProperty("--d", Math.min(i, 6) * 80 + "ms");
      if (io) io.observe(n); else n.classList.add("is-in");
    });
  }
  reveal();

  // Animate items that page scripts add later (lists, tables, grids)
  if ("MutationObserver" in window && !reduce) {
    var mo = new MutationObserver(function (muts) {
      var batch = new Map();
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          var list = batch.get(m.target) || [];
          list.push(n);
          batch.set(m.target, list);
        });
      });
      batch.forEach(function (nodes) {
        nodes.forEach(function (n, i) {
          n.classList.remove("p-pop");
          void n.offsetWidth;
          n.style.setProperty("--d", Math.min(i, 12) * 45 + "ms");
          n.classList.add("p-pop");
        });
      });
    });
    doc.querySelectorAll("[data-stagger]").forEach(function (c) { mo.observe(c, { childList: true }); });
  }

  /* ───────── Pointer effects ───────── */
  doc.addEventListener("pointermove", function (e) {
    var card = e.target.closest && e.target.closest(".p-spot");
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty("--mx", e.clientX - r.left + "px");
    card.style.setProperty("--my", e.clientY - r.top + "px");
  });
  doc.addEventListener("pointerdown", function (e) {
    var btn = e.target.closest && e.target.closest(".btn");
    if (!btn || reduce) return;
    var r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height);
    var rip = doc.createElement("span");
    rip.className = "p-ripple";
    rip.style.width = rip.style.height = size + "px";
    rip.style.left = e.clientX - r.left - size / 2 + "px";
    rip.style.top = e.clientY - r.top - size / 2 + "px";
    btn.appendChild(rip);
    setTimeout(function () { rip.remove(); }, 650);
  });
  if (finePointer && !reduce) {
    doc.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transition = "transform .12s linear, box-shadow .4s";
        card.style.transform = "perspective(900px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 5).toFixed(2) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transition = ""; card.style.transform = ""; });
    });
  }

  /* ───────── Golden embers on any <canvas data-embers> ───────── */
  if (!reduce) {
    doc.querySelectorAll("canvas[data-embers]").forEach(function (cv) {
      var ctx = cv.getContext("2d");
      var sprite = doc.createElement("canvas");
      sprite.width = sprite.height = 64;
      var sg = sprite.getContext("2d");
      var g = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,236,190,1)");
      g.addColorStop(0.25, "rgba(232,190,110,0.55)");
      g.addColorStop(1, "rgba(201,161,74,0)");
      sg.fillStyle = g;
      sg.fillRect(0, 0, 64, 64);
      var W = 0, H = 0, pts = [], t = 0, running = true, mouse = { x: -999, y: -999 };
      function spawn(anyY) {
        return { x: Math.random() * W, y: anyY ? Math.random() * H : H + 10, r: Math.random() * 1.8 + 0.5, vy: -(Math.random() * 0.35 + 0.12), ph: Math.random() * 6.28, tw: Math.random() * 0.04 + 0.01, a: Math.random() * 0.5 + 0.3 };
      }
      function size() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = cv.offsetWidth; H = cv.offsetHeight;
        cv.width = W * dpr; cv.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        pts = []; for (var i = 0; i < Math.min(70, (W * H) / 6000); i++) pts.push(spawn(true));
      }
      function draw() {
        if (!running) return;
        t++;
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        pts.forEach(function (p) {
          p.y += p.vy;
          p.x += Math.sin(t * 0.01 + p.ph) * 0.15;
          var dx = p.x - mouse.x, dy = p.y - mouse.y, dd = Math.sqrt(dx * dx + dy * dy), glow = 1;
          if (dd < 110) { var f = 1 - dd / 110; p.x += (dx / (dd || 1)) * f; p.y += (dy / (dd || 1)) * f; glow = 1 + f; }
          if (p.y < -20) Object.assign(p, spawn(false));
          ctx.globalAlpha = Math.min(1, p.a * (0.6 + 0.4 * Math.sin(t * p.tw + p.ph)) * Math.min(1, p.y / (H * 0.3)) * glow);
          var s = p.r * 9 * Math.min(glow, 1.3);
          ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
        });
        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
      }
      size(); draw();
      window.addEventListener("resize", size);
      var host = cv.parentElement;
      host.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      host.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { var was = running; running = en[0].isIntersecting; if (running && !was) draw(); }).observe(cv);
      }
    });
  }

  /* ───────── Soft page transitions between portal pages ───────── */
  if (!reduce) {
    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      if (!a.closest(".p-sidebar, .p-tabbar, .p-user-menu")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || a.id === "logoutBtn" || a.hasAttribute("data-logout")) return;
      e.preventDefault();
      body.classList.add("p-leave");
      setTimeout(function () { window.location.href = href; }, 220);
    });
    window.addEventListener("pageshow", function () { body.classList.remove("p-leave"); });
  }

  /* ───────── Public API for page scripts ───────── */
  window.Portal = {
    setUser: function (u) {
      if (!u) return;
      var clean = {};
      Object.keys(u).forEach(function (k) { if (u[k] != null && u[k] !== "") clean[k] = u[k]; });
      // a different account signed in on this tab: start fresh
      var base = cached && clean.uid && cached.uid && cached.uid !== clean.uid ? {} : cached || {};
      var merged = Object.assign({}, base, clean);
      cached = merged;
      try { sessionStorage.setItem(STORE_KEY, JSON.stringify(merged)); } catch (e) {}
      applyUser(merged);
    },
    clearUser: function () { try { sessionStorage.removeItem(STORE_KEY); } catch (e) {} },
    countUp: function (node, value, opts) {
      opts = opts || {};
      var target = Number(value) || 0;
      var fmt = opts.format || function (v) { return Math.round(v).toLocaleString("en-IN"); };
      if (reduce) { node.textContent = fmt(target); return; }
      var t0 = performance.now(), dur = opts.duration || 1400;
      (function step(now) {
        var p = Math.min((now - t0) / dur, 1);
        node.textContent = fmt(target * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    },
    reveal: reveal,
    loading: function (on) {
      var bar = doc.querySelector(".p-loadbar");
      if (on && !bar) body.appendChild(el('<div class="p-loadbar" aria-hidden="true"></div>'));
      if (!on && bar) bar.remove();
    },
  };
  // Clear the cached identity when the user logs out
  doc.getElementById("logoutBtn").addEventListener("click", function () { window.Portal.clearUser(); });
})();
