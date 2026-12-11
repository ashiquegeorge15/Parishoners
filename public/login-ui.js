/* Login page: presentation only (auth logic lives in login.js) */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return doc.getElementById(id); };

  $("year").textContent = new Date().getFullYear();

  /* Staggered entrance */
  var i = 0;
  doc.querySelectorAll(".art-brand, .art-title .l > span, .art-eyebrow, .art-verse, .art-feats li").forEach(function (n) {
    n.style.setProperty("--d", 350 + i++ * 90 + "ms");
  });
  i = 0;
  doc.querySelectorAll(".back-link, .auth-box > *, .auth-form > *, .auth-foot").forEach(function (n) {
    n.style.setProperty("--d", 150 + i++ * 60 + "ms");
  });
  requestAnimationFrame(function () { requestAnimationFrame(function () { doc.body.classList.add("ready"); }); });

  /* Crossfading photos + rotating verses */
  var slides = doc.querySelectorAll(".art-slides img");
  var verses = [
    ['"Let your light so shine before men, that they may see your good works."', "Matthew 5:16"],
    ['"For where two or three are gathered together in my name, there am I in the midst of them."', "Matthew 18:20"],
    ['"Thy word is a lamp unto my feet, and a light unto my path."', "Psalm 119:105"],
  ];
  var verse = doc.querySelector("[data-verse]");
  var s = 0;
  if (!reduce && slides.length > 1) {
    setInterval(function () {
      slides[s].classList.remove("is-on");
      s = (s + 1) % slides.length;
      slides[s].classList.add("is-on");
      verse.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(6px)" }], { duration: 400, fill: "forwards" }).onfinish = function () {
        var v = verses[s % verses.length];
        verse.textContent = v[0] + " ";
        var c = doc.createElement("cite");
        c.textContent = v[1];
        verse.appendChild(c);
        verse.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 600, fill: "forwards", easing: "cubic-bezier(.22,1,.36,1)" });
      };
    }, 6500);
  }

  /* Embers */
  var cv = doc.querySelector(".art-embers");
  if (cv && !reduce) {
    var ctx = cv.getContext("2d"), W, H, pts = [], t = 0;
    var sprite = doc.createElement("canvas");
    sprite.width = sprite.height = 64;
    var sg = sprite.getContext("2d"), g = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,236,190,1)");
    g.addColorStop(0.25, "rgba(232,190,110,.55)");
    g.addColorStop(1, "rgba(201,161,74,0)");
    sg.fillStyle = g;
    sg.fillRect(0, 0, 64, 64);
    var spawn = function (any) { return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: Math.random() * 1.8 + 0.5, vy: -(Math.random() * 0.4 + 0.15), ph: Math.random() * 6.28, a: Math.random() * 0.5 + 0.3 }; };
    var size = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.offsetWidth; H = cv.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = []; for (var k = 0; k < Math.min(80, (W * H) / 9000); k++) pts.push(spawn(true));
    };
    var draw = function () {
      t++;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      pts.forEach(function (p) {
        p.y += p.vy; p.x += Math.sin(t * 0.01 + p.ph) * 0.2;
        if (p.y < -20) Object.assign(p, spawn(false));
        ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 0.03 + p.ph)) * Math.min(1, p.y / (H * 0.4));
        var sz = p.r * 9;
        ctx.drawImage(sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
      });
      requestAnimationFrame(draw);
    };
    size(); draw();
    window.addEventListener("resize", size);
  }

  /* Password visibility */
  var pass = $("pass"), email = $("email"), toggle = $("togglePassword");
  toggle.addEventListener("click", function () {
    var show = pass.type === "password";
    pass.type = show ? "text" : "password";
    toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    var icon = toggle.querySelector("i");
    icon.classList.toggle("fa-eye", !show);
    icon.classList.toggle("fa-eye-slash", show);
  });

  /* Caps lock hint */
  pass.addEventListener("keyup", function (e) {
    if (e.getModifierState) $("capsHint").hidden = !e.getModifierState("CapsLock");
  });

  /* Remember the email address */
  var remember = $("remember");
  try {
    var saved = localStorage.getItem("rememberedEmail");
    if (saved) { email.value = saved; remember.checked = true; }
  } catch (e) {}

  /* Inline notice API, used by login.js */
  window.authNotice = function (msg, type) {
    var box = doc.querySelector(".auth-notice");
    if (!box) {
      box = doc.createElement("div");
      box.setAttribute("role", "alert");
      doc.querySelector(".auth-form").prepend(box);
    }
    box.className = "auth-notice" + (type === "info" ? " info" : "");
    box.innerHTML = '<i class="fas ' + (type === "info" ? "fa-circle-info" : "fa-circle-exclamation") + '"></i><span></span>';
    box.querySelector("span").textContent = msg;
  };
  window.authFieldError = function (id) {
    var f = $(id) && $(id).closest(".field");
    if (!f) return;
    f.classList.remove("invalid"); void f.offsetWidth; f.classList.add("invalid");
    $(id).focus();
  };
  [email, pass].forEach(function (inp) {
    inp.addEventListener("input", function () { inp.closest(".field").classList.remove("invalid"); });
  });

  /* Validate, remember, then hand over to login.js. Enter submits. */
  var submit = $("submitBtn");
  submit.addEventListener("click", function (e) {
    if (!email.value.trim() || !/^\S+@\S+\.\S+$/.test(email.value.trim())) {
      e.stopImmediatePropagation();
      window.authNotice("Please enter a valid email address.");
      window.authFieldError("email");
      return;
    }
    if (!pass.value) {
      e.stopImmediatePropagation();
      window.authNotice("Please enter your password.");
      window.authFieldError("pass");
      return;
    }
    try {
      if (remember.checked) localStorage.setItem("rememberedEmail", email.value.trim());
      else localStorage.removeItem("rememberedEmail");
    } catch (err) {}
  });
  [email, pass].forEach(function (inp) {
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); if (!submit.disabled) submit.click(); }
    });
  });

  /* ?error= messages from the portal guard (login.js defines the modal) */
  window.addEventListener("load", function () {
    var err = new URLSearchParams(location.search).get("error");
    if (err === "not_approved" && typeof window.showPendingApprovalModal === "function") window.showPendingApprovalModal();
    else if (err === "check_failed") window.authNotice("We couldn't verify your account. Please try signing in again.");
  });
})();
