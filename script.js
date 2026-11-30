// ============================================================
// Layar loading: hitung mundur 0-100%, lalu panel terbelah terbuka.
// Durasi minimum diatur di MIN_TIME (milidetik).
// ============================================================
(function () {
  const root = document.documentElement;
  const loader = document.querySelector(".preloader");
  if (!loader) return;

  // Tidak aktif kalau pengguna memilih animasi dikurangi.
  if (!root.classList.contains("is-loading")) {
    loader.remove();
    return;
  }

  const MIN_TIME = 1400;   // lama minimum loading
  const MAX_TIME = 7000;   // batas tunggu kalau halaman lambat dimuat
  const bar = loader.querySelector(".preloader__bar i");
  const count = loader.querySelector(".preloader__count");
  const start = performance.now();
  let pageLoaded = document.readyState === "complete";
  let finished = false;

  window.addEventListener("load", function () { pageLoaded = true; });

  function finish() {
    if (finished) return;
    finished = true;
    loader.classList.add("is-done");
    // Animasi hero mulai saat panel mulai terbuka.
    setTimeout(function () { root.classList.remove("is-loading"); }, 450);
    setTimeout(function () { loader.remove(); }, 1800);
  }

  function tick(now) {
    const t = now - start;
    let p = Math.min(t / MIN_TIME, 1);
    p = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    // Tahan di 92% sampai semua gambar dan font selesai dimuat.
    if (!pageLoaded && t < MAX_TIME) p = Math.min(p, 0.92);

    bar.style.setProperty("--p", p.toFixed(3));
    count.textContent = String(Math.round(p * 100)).padStart(3, "0");

    if (p >= 1) {
      finish();
    } else {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
})();

// Tombol ganti tema (mode malam / mode siang).
const themeButton = document.querySelector(".theme-toggle");

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeButton.setAttribute(
    "aria-label",
    theme === "light" ? "Ganti ke mode malam" : "Ganti ke mode siang"
  );
}

applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");

themeButton.addEventListener("click", function () {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// Mengatur menu navigasi di layar kecil.
const menuButton = document.querySelector(".menu-toggle");
const siteNavigation = document.querySelector(".site-nav");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  siteNavigation.classList.remove("is-open");
}

menuButton.addEventListener("click", function () {
  const menuIsOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!menuIsOpen));
  siteNavigation.classList.toggle("is-open", !menuIsOpen);
});

siteNavigation.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});

// Menu juga tertutup saat pengguna menyentuh/klik area di luar menu.
document.addEventListener("pointerdown", function (event) {
  const menuIsOpen = menuButton.getAttribute("aria-expanded") === "true";
  if (!menuIsOpen) return;

  const clickedInsideMenu = siteNavigation.contains(event.target);
  const clickedMenuButton = menuButton.contains(event.target);
  if (!clickedInsideMenu && !clickedMenuButton) {
    closeMenu();
  }
});

// Menandai menu dan indikator samping sesuai bagian yang sedang dilihat.
const spyLinks = document.querySelectorAll("[data-spy]");
const spySections = document.querySelectorAll("main section[id]");

function setActiveSection(id) {
  spyLinks.forEach(function (link) {
    link.classList.toggle("is-active", link.dataset.spy === id);
  });
}

if ("IntersectionObserver" in window) {
  const spyObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  spySections.forEach(function (section) {
    spyObserver.observe(section);
  });
}

setActiveSection("home");

// Mengirim formulir ke email melalui layanan FormSubmit.
const contactForm = document.querySelector(".contact-form");
const formStatus = document.querySelector(".form-status");
const submitButton = contactForm ? contactForm.querySelector('button[type="submit"]') : null;

if (contactForm) contactForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  formStatus.textContent = "Mengirim pesan...";
  formStatus.dataset.state = "";
  submitButton.disabled = true;

  try {
    const response = await fetch(contactForm.action, {
      method: "POST",
      body: new FormData(contactForm),
      headers: {
        Accept: "application/json"
      }
    });

    const result = await response.json();

    if (!response.ok || result.success === false || result.success === "false") {
      throw new Error(result.message || "Pesan belum berhasil dikirim.");
    }

    formStatus.textContent = "Pesan terkirim. Terima kasih sudah menghubungi saya!";
    formStatus.dataset.state = "success";
    contactForm.reset();
  } catch (error) {
    formStatus.textContent = "Pesan belum terkirim. Coba lagi atau kirim email langsung.";
    formStatus.dataset.state = "error";
  } finally {
    submitButton.disabled = false;
  }
});

// ============================================================
// Animasi paralaks dan micro interaction
// ============================================================
(function () {
  const root = document.documentElement;
  root.classList.add("js");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const all = (selector) => Array.from(document.querySelectorAll(selector));

  // ---------- Bar progres gulir + header pintar ----------
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.append(progress);

  const header = document.querySelector(".site-header");

  function updateScrollUi() {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    progress.style.setProperty("--p", max > 0 ? y / max : 0);
    // Setelah digulir sedikit, navbar berubah jadi kapsul dan tetap menempel.
    header.classList.toggle("is-scrolled", y > 40);
  }

  // ---------- Muncul saat digulir (reveal) ----------
  const revealSelector = ".chapter__head, .chapter__body, .site-footer";
  const revealTargets = all(revealSelector);

  revealTargets.forEach(function (el) {
    el.classList.add("reveal");
    const siblings = Array.from(el.parentElement.children).filter(function (n) {
      return n.matches(revealSelector);
    });
    el.style.setProperty("--d", siblings.indexOf(el) * 120 + "ms");
  });

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px -6% 0px" }
    );
    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // ---------- Paralaks (gulir + gerak mouse) ----------
  const hero = document.querySelector(".hero");
  const heroContent = document.querySelector(".hero__content");
  // [selector, kecepatan gulir, kedalaman mouse]
  const heroLayers = [
    [".hero__sky", 0.06, 8],
    [".hero__moon", 0.16, 26],
    [".hero__torii", 0.2, 14],
    [".hero__birds", 0.36, 40],
    [".hero__ridge--left", 0.26, 18],
    [".hero__ridge--right", 0.3, 22],
    [".hero__content", 0.12, -8],
    [".hero__graffiti", 0, -16]
  ].map(function (item) { return [document.querySelector(item[0]), item[1], item[2]]; })
   .filter(function (item) { return item[0]; });

  // [selector, kecepatan] — bergeser pelan mengikuti posisi di layar
  const flowLayers = [].map(function (item) { return [all(item[0]), item[1]]; });

  let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
  let heroVisible = !!hero;
  let frameRequested = false;

  function requestFrame() {
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(frame);
    }
  }

  function frame() {
    frameRequested = false;
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;

    if (heroVisible) {
      const y = Math.min(window.scrollY, window.innerHeight * 1.5);
      heroLayers.forEach(function (layer) {
        const x = -currentX * layer[2];
        const yy = y * layer[1] - currentY * layer[2];
        layer[0].style.translate = x.toFixed(2) + "px " + yy.toFixed(2) + "px";
      });
      if (heroContent) heroContent.style.opacity = clamp(1 - y / (window.innerHeight * 0.85), 0, 1).toFixed(3);
    }

    flowLayers.forEach(function (group) {
      group[0].forEach(function (el) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * group[1];
        el.style.translate = "0 " + offset.toFixed(2) + "px";
      });
    });

    if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
      requestFrame();
    }
  }

  window.addEventListener("scroll", function () {
    updateScrollUi();
    if (!reduce) requestFrame();
  }, { passive: true });
  window.addEventListener("resize", function () {
    updateScrollUi();
    if (!reduce) requestFrame();
  });
  updateScrollUi();

  if (!reduce) {
    if ("IntersectionObserver" in window) {
      if (hero) new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
      }).observe(hero);
    }

    if (fine && hero) {
      hero.addEventListener("pointermove", function (event) {
        targetX = event.clientX / window.innerWidth - 0.5;
        targetY = event.clientY / window.innerHeight - 0.5;
        requestFrame();
      });
      hero.addEventListener("pointerleave", function () {
        targetX = 0;
        targetY = 0;
        requestFrame();
      });
    }
    requestFrame();
  }

  if (reduce || !fine) return;

  // ---------- Kursor: cahaya lembut yang mengikuti ----------
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.append(glow);

  let px = -100, py = -100, gx = -100, gy = -100;

  document.addEventListener("pointermove", function (event) {
    px = event.clientX;
    py = event.clientY;
    glow.style.opacity = "1";
  });
  document.documentElement.addEventListener("pointerleave", function () {
    glow.style.opacity = "0";
  });

  (function followCursor() {
    gx += (px - gx) * 0.08;
    gy += (py - gy) * 0.08;
    glow.style.translate = gx.toFixed(1) + "px " + gy.toFixed(1) + "px";
    requestAnimationFrame(followCursor);
  })();

  // ---------- Tombol magnetis ----------
  all(".button, .play-button, .site-nav__contact, .site-footer__top, .brand__mark").forEach(function (el) {
    el.classList.add("magnetic");
    el.addEventListener("pointermove", function (event) {
      const rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      el.style.translate = dx * 0.22 + "px " + dy * 0.3 + "px";
    });
    el.addEventListener("pointerleave", function () { el.style.translate = ""; });
  });

  // ---------- Efek riak saat tombol diklik ----------
  all(".button, .site-nav__contact").forEach(function (el) {
    el.classList.add("ripple-host");
    el.addEventListener("click", function (event) {
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.width = ripple.style.height = size + "px";
      const cx = event.detail === 0 ? rect.width / 2 : event.clientX - rect.left;
      const cy = event.detail === 0 ? rect.height / 2 : event.clientY - rect.top;
      ripple.style.left = cx - size / 2 + "px";
      ripple.style.top = cy - size / 2 + "px";
      el.append(ripple);
      setTimeout(function () { ripple.remove(); }, 700);
    });
  });

  // ---------- Foto "Tentang" miring 3D (variabel dibaca .about__stage) ----------
  const photo = document.querySelector(".about__photo");
  if (photo) {
    photo.addEventListener("pointermove", function (event) {
      const rect = photo.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      photo.style.setProperty("--rx", (-y * 9).toFixed(2) + "deg");
      photo.style.setProperty("--ry", (x * 11).toFixed(2) + "deg");
    });
    photo.addEventListener("pointerleave", function () {
      photo.style.setProperty("--rx", "0deg");
      photo.style.setProperty("--ry", "0deg");
    });
  }

  // ---------- Klik graffiti / logo: pantulan + percikan bintang ----------
  function burst(x, y) {
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement("span");
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const distance = 50 + Math.random() * 70;
      spark.className = "spark";
      spark.style.left = x + "px";
      spark.style.top = y + "px";
      spark.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      spark.style.setProperty("--dy", Math.sin(angle) * distance + "px");
      document.body.append(spark);
      setTimeout(function () { spark.remove(); }, 800);
    }
  }

  const graffiti = document.querySelector(".hero__graffiti");
  if (graffiti) {
    graffiti.addEventListener("click", function (event) {
      graffiti.classList.remove("is-pop");
      void graffiti.offsetWidth;
      graffiti.classList.add("is-pop");
      burst(event.clientX, event.clientY);
    });
    // Lepas kelas is-pop setelah animasi selesai supaya hover normal lagi.
    graffiti.addEventListener("animationend", function (event) {
      if (event.animationName === "pop") {
        graffiti.classList.remove("is-pop");
      }
    });
  }
  document.querySelector(".brand__mark")?.addEventListener("click", function (event) {
    burst(event.clientX, event.clientY);
  });
  document.querySelector(".about__seal")?.addEventListener("click", function (event) {
    burst(event.clientX, event.clientY);
  });
})();

// ============================================================
// Tentang: paralaks latar (bulan, burung, torii, kanji) mengikuti gulir.
// Hanya menulis satu variabel --py ke .about; CSS yang menggeser lapisannya.
// ============================================================
(function () {
  const about = document.querySelector(".about");
  if (!about) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let queued = false;

  function update() {
    queued = false;
    const rect = about.getBoundingClientRect();
    if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
    about.style.setProperty("--py", (rect.top + rect.height / 2 - window.innerHeight / 2).toFixed(1));
  }

  function request() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  update();
})();

// ============================================================
// Tentang: micro-interaction untuk desktop, tablet, dan HP.
// Mouse memakai hover, layar sentuh memakai ketuk, tekan, dan posisi gulir.
// ============================================================
(function () {
  const about = document.querySelector(".about");
  if (!about) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const touchy = window.matchMedia("(hover: none)").matches;
  const clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  const rand = function (a, b) { return a + Math.random() * (b - a); };
  const all = function (selector) { return Array.from(about.querySelectorAll(selector)); };
  const make = function (cls) {
    const el = document.createElement("span");
    el.className = cls;
    return el;
  };

  // Safari iOS hanya menjalankan :active kalau ada pendengar sentuhan.
  document.addEventListener("touchstart", function () {}, { passive: true });

  // Tandai saat bagian ini masuk layar (memicu dentuman kanji dan bulan).
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        about.classList.add("is-in");
        seen.disconnect();
      }
    }, { threshold: 0.2 });
    seen.observe(about);
  } else {
    about.classList.add("is-in");
  }

  if (reduce) {
    about.classList.add("is-in");
    return;
  }

  // ---------- Judul dipecah per huruf ----------
  let n = 0, lastHead = null;
  all(".about__line, .about__brush").forEach(function (line) {
    const head = line.closest(".chapter__head");
    if (head !== lastHead) { n = 0; lastHead = head; }
    const text = line.textContent.trim().replace(/\s+/g, " ");
    const label = make("visually-hidden");
    const chars = make("about__chars");
    label.textContent = text;
    chars.setAttribute("aria-hidden", "true");

    text.split(" ").forEach(function (word, wi, words) {
      const w = make("w");
      Array.from(word).forEach(function (c) {
        const ch = make("ch");
        ch.textContent = c;
        ch.style.setProperty("--i", n++);
        ch.style.setProperty("--r", rand(-7, 7).toFixed(1) + "deg");
        w.append(ch);
      });
      chars.append(w);
      if (wi < words.length - 1) {
        chars.append(document.createTextNode(" "));
        n++;
      }
    });

    line.textContent = "";
    line.append(label, chars);
    line.classList.add("is-split");
  });

  // ---------- Cat semprot: cipratan + tetesan ----------
  const palette = ["var(--color-red)", "var(--color-red-soft)", "var(--color-red-soft)", "var(--color-text)"];
  const pick = function () { return palette[Math.floor(Math.random() * palette.length)]; };

  function place(el, x, y, color) {
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.setProperty("--c", color);
    document.body.append(el);
    return el;
  }

  function splat(x, y, power) {
    const p = power || 1;
    const color = pick();
    const nodes = [];

    const main = place(make("splat splat--main"), x, y, color);
    main.style.setProperty("--s", rand(30, 48) * p + "px");
    main.style.setProperty("--rot", rand(-40, 40).toFixed(0) + "deg");
    nodes.push(main);

    for (let i = 0; i < 9; i++) {
      const angle = rand(0, Math.PI * 2);
      const dist = rand(28, 105) * p;
      const drop = place(make("splat"), x, y, color);
      drop.style.setProperty("--s", rand(4, 12) * (0.6 + p * 0.4) + "px");
      drop.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      drop.style.setProperty("--dy", Math.sin(angle) * dist + "px");
      nodes.push(drop);
    }

    const drips = p > 1 ? 3 : 2;
    for (let i = 0; i < drips; i++) {
      const drip = place(make("drip"), x + rand(-16, 16) * p, y + rand(2, 12), color);
      drip.style.setProperty("--w", rand(3, 5.5).toFixed(1) + "px");
      drip.style.setProperty("--h", rand(36, 100) * p + "px");
      nodes.push(drip);
    }

    setTimeout(function () { nodes.forEach(function (node) { node.remove(); }); }, 1800);
    if (navigator.vibrate && !fine) navigator.vibrate(10);
  }

  // Dipakai juga oleh seluruh halaman (lihat blok "Cipratan di semua bagian" di bawah).
  window.__paintSplat = splat;

  // ---------- Foto: ketuk = cipratan, sentuh = miring ke arah jari ----------
  const photo = about.querySelector(".about__photo");
  const stage = about.querySelector(".about__stage");

  if (photo && stage) {
    stage.addEventListener("pointerdown", function (event) {
      if (event.target.closest(".about__seal")) return;
      splat(event.clientX, event.clientY, 1);
      if (event.pointerType === "mouse") return;
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      photo.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
      photo.style.setProperty("--ry", (x * 16).toFixed(2) + "deg");
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
      stage.addEventListener(type, function (event) {
        if (event.pointerType === "mouse") return;
        photo.style.setProperty("--rx", "0deg");
        photo.style.setProperty("--ry", "0deg");
      });
    });
  }

  // ---------- Stempel: dicap, cincin menyebar, cipratan besar ----------
  const seal = about.querySelector(".about__seal");
  if (seal) {
    seal.addEventListener("click", function (event) {
      const rect = seal.getBoundingClientRect();
      const x = event.detail === 0 ? rect.left + rect.width / 2 : event.clientX;
      const y = event.detail === 0 ? rect.top + rect.height / 2 : event.clientY;
      seal.classList.remove("is-stamped");
      void seal.offsetWidth;
      seal.classList.add("is-stamped");
      splat(x, y, 1.5);
      setTimeout(function () { seal.classList.remove("is-stamped"); }, 750);
    });
  }

  // ---------- Huruf judul: ketuk = melompat + cipratan kecil ----------
  all(".ch").forEach(function (ch) {
    ch.addEventListener("pointerdown", function (event) {
      ch.classList.remove("is-hop");
      void ch.offsetWidth;
      ch.classList.add("is-hop");
      setTimeout(function () { ch.classList.remove("is-hop"); }, 650);
      splat(event.clientX, event.clientY, 0.5);
    });
  });

  // ---------- Nama: ketuk = bergetar ----------
  const name = about.querySelector(".about__intro span");
  if (name) {
    name.addEventListener("pointerdown", function () {
      name.classList.remove("is-glitch");
      void name.offsetWidth;
      name.classList.add("is-glitch");
      setTimeout(function () { name.classList.remove("is-glitch"); }, 650);
    });
  }

  // ---------- Fakta: ketuk = cipratan kecil ----------
  all(".facts div").forEach(function (row) {
    row.addEventListener("pointerdown", function (event) {
      splat(event.clientX, event.clientY, 0.45);
    });
  });

  // ---------- Layar sentuh: baris fakta dan foto menyala di tengah layar ----------
  if (touchy && "IntersectionObserver" in window) {
    const lit = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-lit", entry.isIntersecting);
      });
    }, { rootMargin: "-42% 0px -42% 0px" });
    all(".facts div").concat(all(".about__stage")).forEach(function (el) { lit.observe(el); });
  }

  // ---------- Jejak kabut semprot di atas judul, foto, dan pita (mouse saja) ----------
  if (fine) {
    let lastMist = 0;
    about.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - lastMist < 45) return;
      if (!event.target.closest(".chapter__head, .about__photo, .about__ticker")) return;
      lastMist = now;
      const dot = make("mist");
      dot.style.left = event.clientX + rand(-6, 6) + "px";
      dot.style.top = event.clientY + rand(-6, 6) + "px";
      dot.style.setProperty("--s", rand(3, 8).toFixed(1) + "px");
      dot.style.setProperty("--dx", rand(-18, 18).toFixed(0) + "px");
      dot.style.setProperty("--dy", rand(6, 28).toFixed(0) + "px");
      document.body.append(dot);
      setTimeout(function () { dot.remove(); }, 900);
    });
  }

  // ---------- Pita teks: jalan sendiri, ngebut saat digulir, berbalik saat diketuk ----------
  const ticker = about.querySelector(".about__ticker");
  const track = ticker && ticker.querySelector(".about__ticker-track");

  if (track) {
    track.classList.add("is-js");
    let x = 0;
    let dir = -1;
    let mult = 1;
    let vel = 0;
    let lastY = window.scrollY;
    let lastSkew = 0;
    let last = performance.now();
    let half = track.scrollWidth / 2;
    let running = false;
    let moved = 0;

    function measure() { half = track.scrollWidth / 2; }

    function loop(now) {
      if (!running) return;
      const dt = Math.min(now - last, 50) / 16.67;
      last = now;

      const raw = window.scrollY - lastY;
      lastY = window.scrollY;
      vel += (raw - vel) * 0.15;

      x += dir * mult * 1.1 * dt - vel * 0.8;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.translate = x.toFixed(2) + "px 0";

      const skew = clamp(vel * -0.35, -7, 7);
      if (Math.abs(skew - lastSkew) > 0.05) {
        lastSkew = skew;
        about.style.setProperty("--sk", skew.toFixed(2) + "deg");
      }
      requestAnimationFrame(loop);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      lastY = window.scrollY;
      requestAnimationFrame(loop);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) start();
        else running = false;
      }).observe(about);
    } else {
      start();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) running = false;
      else start();
    });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);

    ticker.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") mult = 0.2;
    });
    ticker.addEventListener("pointerleave", function () { mult = 1; });
    let lastPX = 0;
    let pressed = false;

    ticker.addEventListener("pointerdown", function (event) {
      pressed = true;
      mult = 0;
      moved = 0;
      lastPX = event.clientX;
      if (event.pointerType !== "mouse") ticker.setPointerCapture(event.pointerId);
    });
    ticker.addEventListener("pointermove", function (event) {
      // Menyeret pita dengan jari atau mouse yang ditekan.
      if (!pressed) return;
      const dx = event.clientX - lastPX;
      lastPX = event.clientX;
      x += dx;
      moved += Math.abs(dx);
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      ticker.addEventListener(type, function (event) {
        pressed = false;
        mult = event.pointerType === "mouse" ? 0.2 : 1;
      });
    });
    ticker.addEventListener("click", function () {
      if (moved < 6) dir *= -1;
    });
  }
})();

// ============================================================
// Bagian 3-6 + footer: muncul berurutan, garis waktu tergambar,
// paralaks ringan, miring 3D (mouse), menyala di tengah layar (sentuh).
// Semua memakai IntersectionObserver + satu rAF, dan berhenti saat di luar layar.
// ============================================================
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const all = (s) => Array.from(document.querySelectorAll(s));
  const secs = all(".chapter--ink");
  if (!secs.length || !("IntersectionObserver" in window)) return;

  // Muncul berurutan
  if (!reduce) {
    const items = all(".trail__item, .work__info > div, .work__tags li, .form-field, .contact-form__footer");
    const io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    items.forEach(function (el) {
      const i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty("--d", Math.min(i, 6) * 90 + "ms");
      el.classList.add("st");
      io.observe(el);
    });
  }

  // Bagian yang sedang terlihat: paralaks + progres garis waktu
  const live = new Set();
  let ticking = false;
  const vis = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      e.target.classList.toggle("in-view", e.isIntersecting);
      e.isIntersecting ? live.add(e.target) : live.delete(e.target);
    });
    update();
  }, { rootMargin: "15% 0px" });
  secs.forEach(function (s) { vis.observe(s); });

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    live.forEach(function (s) {
      const r = s.getBoundingClientRect();
      if (!reduce) s.style.setProperty("--sp", Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)).toFixed(3));
      const trail = s.querySelector(".trail");
      if (trail) {
        const t = trail.getBoundingClientRect();
        trail.style.setProperty("--tp", reduce ? 1 : Math.max(0.02, Math.min(1, (vh * 0.62 - t.top) / t.height)).toFixed(3));
        trail.querySelectorAll(".trail__item").forEach(function (it) {
          it.classList.toggle("done", it.getBoundingClientRect().top < vh * 0.62);
        });
      }
    });
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("resize", update, { passive: true });

  // Layar sentuh: elemen yang pas di tengah layar "menyala" (pengganti hover)
  if (!fine) {
    const lit = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("is-lit", e.isIntersecting); });
    }, { rootMargin: "-42% 0px -42% 0px" });
    all(".trail__item, .work__frame").forEach(function (el) { lit.observe(el); });
  }

  // Mouse: panel skill dan jendela proyek miring mengikuti kursor
  if (fine && !reduce) {
    all(".work__frame").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 6 + "deg");
        el.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 5 + "deg");
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }
})();

// Tahun di footer ikut tahun sekarang.
(function () {
  var el = document.getElementById("tahun");
  if (el) el.textContent = new Date().getFullYear();
})();

// ============================================================
// Cipratan cat di semua bagian: ketuk/klik area kosong mana pun
// (hero, pengalaman, skill, proyek, kontak, footer) memunculkan cipratan.
// Dipicu saat jari/mouse dilepas tanpa bergeser, jadi gulir di HP tidak ikut memicu.
// ============================================================
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const skip = "a, button, input, textarea, select, label, summary, [role='tab'], .ch, .about__stage, .about__seal, .facts div, .about__ticker, .hero__graffiti, .brand__mark, .site-nav, .menu-button";
  let down = null, last = 0;

  document.addEventListener("pointerdown", function (e) {
    down = (e.pointerType === "mouse" && e.button !== 0) || e.target.closest(skip)
      ? null : { x: e.clientX, y: e.clientY, t: performance.now() };
  }, { passive: true });

  document.addEventListener("pointerup", function (e) {
    if (!down || typeof window.__paintSplat !== "function") return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 450;
    down = null;
    if (moved > 10 || !quick) return;
    if (String(window.getSelection && window.getSelection()).length) return;
    const now = performance.now();
    if (now - last < 140) return;
    last = now;
    window.__paintSplat(e.clientX, e.clientY, 0.8);
  }, { passive: true });
})();

// ============================================================
// FX: text scramble + animasi masuk untuk Pengalaman sampai Footer
// (juga dipakai di sertifikat.html). Dimatikan otomatis kalau pengguna
// memilih animasi dikurangi. Gaya ada di style.css bagian "FX".
// ============================================================
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const root = document.documentElement;
  root.classList.add("fx");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const all = (s, r) => Array.from((r || document).querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (s) => s[(Math.random() * s.length) | 0];
  const UP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", LO = "abcdefghijklmnopqrstuvwxyz", DG = "0123456789", SY = "#%&*+<>/=?$@";

  function glyph(c) {
    if (Math.random() < 0.16 && /[A-Za-z0-9]/.test(c)) return pick(SY);
    if (/[A-Z]/.test(c)) return pick(UP);
    if (/[a-z]/.test(c)) return pick(LO);
    if (/[0-9]/.test(c)) return pick(DG);
    return null; // tanda baca dibiarkan
  }

  // ---------- Siapkan elemen: pecah per huruf (label asli tetap untuk pembaca layar & mesin pencari) ----------
  function prep(el) {
    if (el.__sx) return el.__sx;
    // Elemen berisi teks saja, atau satu simpul teks di samping ikon/panah (anak elemen dibiarkan).
    let node = null;
    if (el.children.length) {
      const tns = Array.from(el.childNodes).filter(function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (tns.length !== 1) return null;
      node = tns[0];
    }
    const raw = node ? node.textContent : el.textContent;
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text) return null;
    // Tag khusus (bukan <span>) supaya tidak terkena aturan CSS "x span" milik bagian lain.
    const label = document.createElement("sx-l");
    label.className = "visually-hidden";
    label.textContent = text;
    const wrap = document.createElement("sx-r");
    wrap.className = "sx";
    wrap.setAttribute("aria-hidden", "true");
    const chars = [];
    text.split(" ").forEach(function (word, wi, words) {
      const w = document.createElement("sx-w");
      w.className = "sx-w";
      Array.from(word).forEach(function (c) {
        const s = document.createElement("sx-c");
        s.className = "sx-c";
        s.dataset.c = c;
        s.textContent = c;
        w.append(s);
        chars.push(s);
      });
      wrap.append(w);
      if (wi < words.length - 1) wrap.append(document.createTextNode(" "));
    });
    if (node) {
      const frag = document.createDocumentFragment();
      if (/^\s/.test(raw)) frag.append(document.createTextNode(" "));
      frag.append(label, wrap);
      if (/\s$/.test(raw)) frag.append(document.createTextNode(" "));
      node.replaceWith(frag);
    } else {
      el.textContent = "";
      el.append(label, wrap);
    }
    el.classList.add("sx-on");
    el.__sx = { chars: chars, running: false };
    return el.__sx;
  }

  // ---------- Animasi scramble ----------
  function run(el, opts) {
    opts = opts || {};
    const s = prep(el);
    if (!s || s.running) return;
    s.running = true;
    const tok = s.token = (s.token || 0) + 1;

    // Kunci lebar tiap huruf supaya tata letak tidak bergeser selama acak.
    s.chars.forEach(function (c) { c.style.width = ""; c.textContent = c.dataset.c; c.classList.remove("sx-scr"); });
    const widths = s.chars.map(function (c) { return parseFloat(getComputedStyle(c).width) || 0; });
    s.chars.forEach(function (c, i) { if (widths[i] > 0) c.style.width = widths[i] + "px"; });

    const n = s.chars.length;
    const quick = !!opts.quick;
    const spread = quick ? 380 : Math.min(1100, 380 + n * 26);
    const t0 = performance.now() + (opts.delay || 0);
    const plan = s.chars.map(function (c, i) {
      const start = quick ? (i / n) * 80 : (i / n) * spread * 0.6 + rand(0, 140);
      return { c: c, ch: c.dataset.c, start: start, end: start + (quick ? rand(160, 300) : rand(320, 620)), last: 0, fin: false };
    });
    if (quick) s.chars.forEach(function (c) { c.classList.add("on"); });

    function frame(now) {
      if (s.token !== tok) return; // dibatalkan (elemen sudah keluar layar)
      const t = now - t0;
      if (t < 0) { requestAnimationFrame(frame); return; }
      let live = false;
      for (let i = 0; i < plan.length; i++) {
        const p = plan[i];
        if (p.fin) continue;
        if (t >= p.end) {
          p.fin = true;
          p.c.textContent = p.ch;
          p.c.classList.remove("sx-scr");
          p.c.classList.add("on");
          continue;
        }
        live = true;
        if (t >= p.start) {
          p.c.classList.add("on", "sx-scr");
          if (now - p.last > 48) {
            p.last = now;
            const g = glyph(p.ch);
            p.c.textContent = g === null ? p.ch : g;
          }
        }
      }
      if (live) {
        requestAnimationFrame(frame);
      } else {
        s.chars.forEach(function (c) { c.style.width = ""; });
        s.running = false;
        el.classList.add("sx-done");
      }
    }
    requestAnimationFrame(frame);
  }

  // Kembalikan elemen ke keadaan "belum tampil" supaya animasi bisa diputar lagi saat masuk layar.
  function reset(el) {
    const s = el.__sx;
    if (!s) return;
    s.token = (s.token || 0) + 1;
    s.running = false;
    s.chars.forEach(function (c) {
      c.style.width = "";
      c.textContent = c.dataset.c;
      c.classList.remove("on", "sx-scr");
    });
    el.classList.remove("sx-done");
  }

  // Tunggu layar loading selesai dan font siap, supaya animasi pertama terlihat jelas.
  const root2 = document.documentElement;
  const startGate = new Promise(function (resolve) {
    if (!root2.classList.contains("is-loading")) { resolve(); return; }
    const mo = new MutationObserver(function () {
      if (!root2.classList.contains("is-loading")) { mo.disconnect(); resolve(); }
    });
    mo.observe(root2, { attributes: true, attributeFilter: ["class"] });
  });

  // ---------- Daftar elemen yang di-scramble ----------
  const headings = all(".chapter--ink .chapter__head h1, .chapter--ink .chapter__head h2, .about .chapter__head h2");
  const smalls = all([
    ".trail h3", ".trail .tag", ".trail time", ".work__info h3", ".work__lead", ".work__tags li",
    ".skill h3", ".cert__title", ".cert-group__title", ".cert .tag", ".site-footer__title", ".site-footer__kicker",
    ".site-footer__col h3", ".crumbs span:last-child",
    ".about .eyebrow", ".facts dt", ".facts dd", ".about__photo figcaption",
    ".about__intro small", ".about__intro span",
    ".hero .eyebrow", ".hero__line", ".hero__description",
    ".button", ".text-link", ".play-button > span:last-child",
    ".site-footer__col a", ".site-footer__bar p", ".site-footer__about p"
  ].join(","));
  // Navbar dan merek: langsung jalan saat halaman dibuka dan tiap kali disorot kursor.
  const navTexts = all(".site-nav a, .brand__text strong, .brand__text small");
  navTexts.forEach(prep);

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  // Judul: tiap baris (about__line / about__brush) di-scramble berurutan.
  const headParts = new Map();
  headings.forEach(function (h) {
    // Judul Tentang sudah dipecah per huruf oleh blok di atas: kembalikan dulu ke teks utuh.
    all(".about__line.is-split, .about__brush.is-split", h).forEach(function (p) {
      const lab = p.querySelector(":scope > .visually-hidden");
      if (lab) { p.textContent = lab.textContent; p.classList.remove("is-split"); }
    });
    const parts = all(".about__line, .about__brush", h).filter(function (p) { return !p.children.length; });
    const list = parts.length ? parts : (h.children.length ? [] : [h]);
    list.forEach(prep);
    headParts.set(h, list);
  });
  smalls.forEach(prep);

  const textObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      const el = e.target;
      if (!e.isIntersecting) {
        // Keluar layar: sembunyikan lagi, supaya saat kembali ke sini animasinya main ulang.
        if (headParts.has(el)) headParts.get(el).forEach(reset); else reset(el);
        return;
      }
      Promise.all([fontsReady, startGate]).then(function () {
        if (headParts.has(el)) {
          headParts.get(el).forEach(function (part, i) { run(part, { delay: 150 + i * 420 }); });
        } else {
          const sibs = Array.from(el.parentElement.children);
          run(el, { delay: Math.min(sibs.indexOf(el), 6) * 90 });
        }
      });
    });
  }, { threshold: 0.01, rootMargin: "0px 0px -8% 0px" });
  headings.forEach(function (h) { if (headParts.get(h).length) textObserver.observe(h); });
  smalls.forEach(function (el) { if (el.__sx) textObserver.observe(el); });
  Promise.all([fontsReady, startGate]).then(function () {
    navTexts.forEach(function (el, i) { if (el.__sx) run(el, { delay: 250 + i * 70 }); });
  });

  // Arahkan kursor ke tulisan: diacak sebentar lagi.
  if (fine) {
    const again = function (el) {
      el.addEventListener("pointerenter", function () {
        if (el.classList.contains("sx-done")) run(el, { quick: true });
      });
    };
    headParts.forEach(function (list) { list.forEach(again); });
    smalls.forEach(function (el) { if (el.__sx) again(el); });
    navTexts.forEach(function (el) { if (el.__sx) again(el); });
  }

  // ---------- Paragraf: kata naik satu per satu ----------
  const paras = all(".chapter--ink .chapter__head p, .cert-intro, .work__text > p, .cert__info > p, .trail p, .about__text");
  paras.forEach(function (p) {
    let n = 0;
    // Pecah tiap simpul teks (termasuk di dalam <strong>) menjadi kata; elemen pembungkus tetap utuh.
    (function walk(node) {
      Array.from(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          const words = c.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          words.forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(document.createTextNode(" ")); return; }
            const wd = document.createElement("span");
            wd.className = "wd";
            const inner = document.createElement("span");
            inner.textContent = w;
            inner.style.setProperty("--i", Math.min(n++, 46));
            wd.append(inner);
            frag.append(wd);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) {
          walk(c);
        }
      });
    })(p);
    p.classList.add("wd-on");
  });
  const wordObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        startGate.then(function () {
          // Pastikan masih terlihat sebelum memutar animasi
          if (e.target.__inView) e.target.classList.add("wd-in");
        });
        e.target.__inView = true;
      } else {
        e.target.__inView = false;
        e.target.classList.remove("wd-in");
      }
    });
  }, { threshold: 0.05, rootMargin: "0px 0px -6% 0px" });
  paras.forEach(function (p) { wordObserver.observe(p); });

  // ---------- Animasi masuk kartu, jendela, formulir, footer ----------
  function countUp(el) {
    const b = el.querySelector(".skill__meta b");
    if (!b) return;
    const target = parseInt(b.textContent, 10) || 0;
    const t0 = performance.now() + 300;
    const dur = 1100;
    b.textContent = "0%";
    (function step(now) {
      const t = Math.min(Math.max((now - t0) / dur, 0), 1);
      b.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + "%";
      if (t < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  const fxTargets = all(".skill, .work__frame, .contact-form, .cert__meta > div, .site-footer__about, .site-footer__col");
  // Elemen yang di-clip (tirai/sapuan) tidak terbaca IntersectionObserver, jadi induknya yang diamati.
  const triggers = new Map();
  const fxObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      fxObserver.unobserve(e.target);
      (triggers.get(e.target) || []).forEach(function (el) {
        el.classList.add("fx-in");
        if (el.classList.contains("skill")) countUp(el);
      });
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  fxTargets.forEach(function (el) {
    const sibs = Array.from(el.parentElement.children);
    const i = Math.min(sibs.indexOf(el), 8);
    el.style.setProperty("--fd", i * 110 + "ms");
    el.style.setProperty("--k", i);
    const trg = el.matches(".work__frame, .contact-form") ? el.parentElement : el;
    if (!triggers.has(trg)) { triggers.set(trg, []); fxObserver.observe(trg); }
    triggers.get(trg).push(el);
  });

  // ---------- Kartu skill: miring 3D + kilau mengikuti kursor ----------
  if (fine) {
    all(".skill").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        card.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }
})();
