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

// Menandai menu sesuai bagian yang sedang dilihat.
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

const year = document.getElementById("tahun");
if (year) year.textContent = new Date().getFullYear();

// ============================================================
// Latar: matriks titik. Gelombang cahaya pelan melintas, titik di sekitar
// kursor menyala, dan tanda "+" bergeser lebih cepat (paralaks).
// ============================================================
(function () {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "terrain";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GAP = 32;
  let w = 0, h = 0, color = "", mx = -999, my = -999;

  function draw(time) {
    const t = still ? 0 : time / 1000;
    const scroll = still ? 0 : window.scrollY;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;

    const shift = (scroll * 0.15) % GAP;
    for (let y = -shift; y < h + GAP; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const wave = Math.pow(Math.max(0, Math.sin((x + y + scroll * 0.15) * 0.006 - t * 0.7)), 6);
        const near = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 160);
        const lit = Math.max(wave * 0.7, near);
        const size = 1.6 + lit * 1.4;
        ctx.globalAlpha = 0.2 + lit * 0.4;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }

    // Lapisan depan: tanda silang jarang yang bergerak lebih cepat.
    const step = GAP * 8, far = (scroll * 0.4) % step;
    ctx.globalAlpha = 0.3;
    for (let y = -far, row = Math.floor((scroll * 0.4) / step); y < h + step; y += step, row++) {
      for (let x = (row % 2 ? step : step / 2); x < w; x += step) {
        ctx.fillRect(x - 6, y, 13, 1);
        ctx.fillRect(x, y - 6, 1, 13);
      }
    }
    ctx.globalAlpha = 1;
  }

  function theme() {
    color = getComputedStyle(root).getPropertyValue("--glow").trim() || "#e6e8ec";
    draw(0);
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    theme();
  }

  function loop(time) { draw(time); requestAnimationFrame(loop); }

  window.addEventListener("pointermove", function (e) {
    if (!still && e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; }
  });
  root.addEventListener("pointerleave", function () { mx = my = -999; });
  window.addEventListener("resize", resize);
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  if (!still) requestAnimationFrame(loop);
})();

// ============================================================
// Animasi gulir: elemen muncul bertahap, foto dan judul bergeser pelan.
// ============================================================
(function () {
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.remove("wait");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  document.querySelectorAll(".section__head, .prose p, .facts div, .trail li, .skills li, .work__frame, .work__info, .contact-form, .cert, .cert-more li").forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.style.setProperty("--d", (Array.prototype.indexOf.call(el.parentNode.children, el) % 4) * 90 + "ms");
    el.classList.add("rise", "wait");
    io.observe(el);
  });

  const photo = document.querySelector(".hero__photo img");
  const copy = document.querySelector(".hero__content");
  const work = document.querySelector("#project .work__screen img");
  let queued = false;
  window.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      const y = window.scrollY;
      if (photo && y < window.innerHeight * 1.5) {
        photo.style.translate = "0 " + y * 0.12 + "px";
        copy.style.translate = "0 " + y * -0.06 + "px";
      }
      if (work) {
        const r = work.parentNode.getBoundingClientRect();
        work.style.translate = "0 " + (r.top + r.height / 2 - window.innerHeight / 2) * -0.04 + "px";
      }
    });
  }, { passive: true });
})();
