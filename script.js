/* =========================================================
   script.js
   ---------------------------------------------------------
   File ini dibagi jadi bagian bernomor. Setiap bagian berdiri sendiri,
   jadi kalau satu bagian dihapus, bagian lain tetap jalan.

   DAFTAR ISI
   1. Ganti tema (gelap dan terang)
   2. Menu di layar HP
   3. Menu menyala sesuai bagian yang dilihat
   4. Formulir kontak
   5. Tahun otomatis di kaki halaman
   6. Latar titik-titik
   7. Animasi muncul saat gulir
   8. Efek paralaks (gerak pelan saat gulir)
   9. Layar muat (animasi pembuka)
   10. Kalender kontribusi GitHub

   11. Isian cair pada nama besar


   ========================================================= */


/* ---------------------------------------------------------
   Data yang dipakai di beberapa bagian
   --------------------------------------------------------- */
const elemenHtml = document.documentElement;

// true jika pengguna mengaktifkan "kurangi gerakan" di perangkatnya
const kurangiGerakan = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


/* =========================================================
   1. GANTI TEMA
   Tema disimpan di atribut data-tema pada tag <html>.
   Nilainya "gelap" atau "terang". CSS membaca atribut ini.
   ========================================================= */
const tombolTema = document.querySelector(".tombol-tema");

// Memasang tema, lalu memperbarui label tombol untuk pembaca layar
function terapkanTema(tema) {
  elemenHtml.setAttribute("data-tema", tema);

  if (tema === "terang") {
    tombolTema.setAttribute("aria-label", "Ganti ke mode malam");
  } else {
    tombolTema.setAttribute("aria-label", "Ganti ke mode siang");
  }
}

// Saat halaman dibuka, label tombol disesuaikan dengan tema yang aktif
terapkanTema(elemenHtml.getAttribute("data-tema") === "terang" ? "terang" : "gelap");

// Saat tombol diklik: tukar tema, lalu simpan pilihan di browser
tombolTema.addEventListener("click", function () {
  const temaSekarang = elemenHtml.getAttribute("data-tema");
  const temaBaru = temaSekarang === "terang" ? "gelap" : "terang";

  terapkanTema(temaBaru);

  try {
    localStorage.setItem("tema", temaBaru);
  } catch (galat) {
    // Penyimpanan bisa saja diblokir browser. Tidak masalah, tema tetap berganti.
  }
});


/* =========================================================
   2. MENU DI LAYAR HP
   Di layar kecil, menu disembunyikan. Tombol "Menu" membuka dan
   menutupnya dengan menambah atau mencopot kelas "terbuka".
   ========================================================= */
const tombolMenu = document.querySelector(".tombol-menu");
const menuNavigasi = document.querySelector(".menu-navigasi");

function menuSedangTerbuka() {
  return tombolMenu.getAttribute("aria-expanded") === "true";
}

// Tulisan di tombol berganti: "Menu" saat tertutup, "Tutup" saat terbuka
const labelMenu = tombolMenu.querySelector("span");

function aturMenu(terbuka) {
  tombolMenu.setAttribute("aria-expanded", String(terbuka));
  menuNavigasi.classList.toggle("terbuka", terbuka);
  labelMenu.textContent = terbuka ? "Tutup" : "Menu";
}

function tutupMenu() {
  aturMenu(false);
}

// Klik tombol Menu: buka jika tertutup, tutup jika terbuka
tombolMenu.addEventListener("click", function () {
  aturMenu(!menuSedangTerbuka());
});

// Klik salah satu menu: tutup menu
menuNavigasi.querySelectorAll("a").forEach(function (tautan) {
  tautan.addEventListener("click", tutupMenu);
});

// Tekan tombol Esc: tutup menu
document.addEventListener("keydown", function (kejadian) {
  if (kejadian.key === "Escape") {
    tutupMenu();
  }
});

// Sentuh area di luar menu: tutup menu
document.addEventListener("pointerdown", function (kejadian) {
  if (!menuSedangTerbuka()) return;

  const diDalamMenu = menuNavigasi.contains(kejadian.target);
  const diTombolMenu = tombolMenu.contains(kejadian.target);

  if (!diDalamMenu && !diTombolMenu) {
    tutupMenu();
  }
});


/* =========================================================
   3. MENU MENYALA SESUAI BAGIAN YANG DILIHAT
   Tiap menu punya atribut data-menu yang sama dengan id bagiannya.
   Contoh: <a data-menu="tentang"> menyala saat bagian id="tentang" terlihat.
   Kelas "aktif" dipasang pada menu yang sedang menyala.
   ========================================================= */
const daftarMenu = document.querySelectorAll("[data-menu]");
const daftarBagian = document.querySelectorAll("main section[id]");

function nyalakanMenu(idBagian) {
  daftarMenu.forEach(function (menu) {
    menu.classList.toggle("aktif", menu.dataset.menu === idBagian);
  });
}

// IntersectionObserver = pengamat yang memberi tahu saat elemen masuk ke layar
if ("IntersectionObserver" in window) {
  const pengamatBagian = new IntersectionObserver(
    function (daftarLaporan) {
      daftarLaporan.forEach(function (laporan) {
        if (laporan.isIntersecting) {
          nyalakanMenu(laporan.target.id);
        }
      });
    },
    // Bagian dianggap "dilihat" saat melewati garis di sekitar tengah layar
    { rootMargin: "-40% 0px -55% 0px" }
  );

  daftarBagian.forEach(function (bagian) {
    pengamatBagian.observe(bagian);
  });
}

nyalakanMenu("beranda");


/* =========================================================
   4. FORMULIR KONTAK
   Pesan dikirim ke email lewat layanan FormSubmit.
   Alamat tujuan ada di atribut action pada tag <form> di index.html.
   ========================================================= */
const formKontak = document.querySelector(".form-kontak");
const statusForm = document.querySelector(".status-form");

// Bagian ini hanya jalan jika halaman punya formulir (halaman sertifikat tidak punya)
if (formKontak) {
  const tombolKirim = formKontak.querySelector('button[type="submit"]');

  // "async" dan "await" membuat kode menunggu balasan server sebelum lanjut
  formKontak.addEventListener("submit", async function (kejadian) {
    kejadian.preventDefault(); // cegah halaman memuat ulang

    statusForm.textContent = "Mengirim pesan...";
    statusForm.dataset.status = "";
    tombolKirim.disabled = true;

    try {
      const balasan = await fetch(formKontak.action, {
        method: "POST",
        body: new FormData(formKontak),
        headers: { Accept: "application/json" }
      });
      const hasil = await balasan.json();

      // Anggap gagal jika server menolak
      if (!balasan.ok || hasil.success === false || hasil.success === "false") {
        throw new Error(hasil.message || "Pesan belum berhasil dikirim.");
      }

      statusForm.textContent = "Pesan terkirim. Terima kasih sudah menghubungi saya!";
      statusForm.dataset.status = "berhasil";
      formKontak.reset(); // kosongkan kolom
    } catch (galat) {
      statusForm.textContent = "Pesan belum terkirim. Coba lagi atau kirim email langsung.";
      statusForm.dataset.status = "gagal";
    } finally {
      // Bagian "finally" selalu jalan, berhasil maupun gagal
      tombolKirim.disabled = false;
    }
  });
}


/* =========================================================
   5. TAHUN OTOMATIS DI KAKI HALAMAN
   ========================================================= */
const tempatTahun = document.getElementById("tahun");

if (tempatTahun) {
  tempatTahun.textContent = new Date().getFullYear();
}


/* =========================================================
   6. LATAR TITIK-TITIK
   Kanvas penuh layar di belakang halaman. Isinya:
   - titik-titik kecil berbaris rapi
   - gelombang cahaya pelan yang lewat
   - titik di sekitar kursor menyala
   - tanda "+" jarang yang bergerak lebih cepat saat gulir
   ========================================================= */
const JARAK_TITIK = 32;       // jarak antar titik (piksel). Makin besar, makin jarang.
const JARI_JARI_KURSOR = 160; // seberapa luas titik menyala di sekitar kursor

let kanvas = null;            // elemen <canvas>
let pena = null;              // alat gambar milik kanvas
let lebarLayar = 0;
let tinggiLayar = 0;
let warnaTitik = "#e6e8ec";   // diambil dari variabel --cahaya di CSS
let kursorX = -999;           // posisi kursor. -999 artinya di luar layar.
let kursorY = -999;

// Mengambil warna titik dari CSS, supaya ikut berubah saat tema berganti
function ambilWarnaTitik() {
  const warna = getComputedStyle(elemenHtml).getPropertyValue("--cahaya").trim();
  warnaTitik = warna || "#e6e8ec";
  gambarLatar(0);
}

// Menyesuaikan ukuran kanvas dengan ukuran layar
function aturUkuranKanvas() {
  const kerapatan = Math.min(window.devicePixelRatio || 1, 1.5);
  lebarLayar = window.innerWidth;
  tinggiLayar = window.innerHeight;

  kanvas.width = lebarLayar * kerapatan;
  kanvas.height = tinggiLayar * kerapatan;
  pena.setTransform(kerapatan, 0, 0, kerapatan, 0, 0);

  ambilWarnaTitik();
}

// Menggambar satu bingkai latar. "waktu" dalam milidetik.
function gambarLatar(waktu) {
  const detik = kurangiGerakan ? 0 : waktu / 1000;
  const gulir = kurangiGerakan ? 0 : window.scrollY;

  pena.clearRect(0, 0, lebarLayar, tinggiLayar);
  pena.fillStyle = warnaTitik;

  // Lapisan 1: titik-titik. Bergeser pelan mengikuti gulir.
  const geseran = (gulir * 0.15) % JARAK_TITIK;

  for (let y = -geseran; y < tinggiLayar + JARAK_TITIK; y += JARAK_TITIK) {
    for (let x = JARAK_TITIK / 2; x < lebarLayar; x += JARAK_TITIK) {
      // Gelombang cahaya: nilainya 0 sampai 1, bergerak seiring waktu
      const gelombang = Math.pow(Math.max(0, Math.sin((x + y + gulir * 0.15) * 0.006 - detik * 0.7)), 6);

      // Kedekatan dengan kursor: 1 jika tepat di kursor, 0 jika jauh
      const jarakKeKursor = Math.hypot(x - kursorX, y - kursorY);
      const dekatKursor = Math.max(0, 1 - jarakKeKursor / JARI_JARI_KURSOR);

      // Titik paling terang antara efek gelombang dan efek kursor
      const terang = Math.max(gelombang * 0.7, dekatKursor);
      const ukuran = 1.6 + terang * 1.4;

      pena.globalAlpha = 0.2 + terang * 0.4;
      pena.fillRect(x - ukuran / 2, y - ukuran / 2, ukuran, ukuran);
    }
  }

  // Lapisan 2: tanda "+" jarang yang bergerak lebih cepat
  const jarakTanda = JARAK_TITIK * 8;
  const geseranTanda = (gulir * 0.4) % jarakTanda;
  let baris = Math.floor((gulir * 0.4) / jarakTanda);

  pena.globalAlpha = 0.3;

  for (let y = -geseranTanda; y < tinggiLayar + jarakTanda; y += jarakTanda) {
    // Baris ganjil dan genap dibuat selang-seling
    const mulaiX = baris % 2 ? jarakTanda : jarakTanda / 2;

    for (let x = mulaiX; x < lebarLayar; x += jarakTanda) {
      pena.fillRect(x - 6, y, 13, 1); // garis datar
      pena.fillRect(x, y - 6, 1, 13); // garis tegak
    }
    baris++;
  }

  pena.globalAlpha = 1;
}

// Menggambar ulang terus-menerus supaya gelombang bergerak
function putarAnimasiLatar(waktu) {
  gambarLatar(waktu);
  requestAnimationFrame(putarAnimasiLatar);
}

function mulaiLatarTitik() {
  kanvas = document.createElement("canvas");
  pena = kanvas.getContext("2d");
  if (!pena) return; // browser tidak mendukung kanvas

  kanvas.className = "latar-titik";
  kanvas.setAttribute("aria-hidden", "true");
  document.body.prepend(kanvas);

  // Catat posisi kursor (hanya untuk mouse, bukan layar sentuh)
  window.addEventListener("pointermove", function (kejadian) {
    if (!kurangiGerakan && kejadian.pointerType === "mouse") {
      kursorX = kejadian.clientX;
      kursorY = kejadian.clientY;
    }
  });

  // Kursor keluar dari jendela: matikan efek kursor
  elemenHtml.addEventListener("pointerleave", function () {
    kursorX = -999;
    kursorY = -999;
  });

  window.addEventListener("resize", aturUkuranKanvas);

  // Saat tema berganti, ambil lagi warna titiknya
  new MutationObserver(ambilWarnaTitik).observe(elemenHtml, {
    attributes: true,
    attributeFilter: ["data-tema"]
  });

  aturUkuranKanvas();

  if (!kurangiGerakan) {
    requestAnimationFrame(putarAnimasiLatar);
  }
}

mulaiLatarTitik();


/* =========================================================
   7. ANIMASI MUNCUL SAAT GULIR
   Elemen yang masih di bawah layar diberi kelas "menunggu"
   (transparan dan turun sedikit). Saat elemen terlihat, kelas itu
   dicopot dan diganti "muncul" (animasinya ada di style.css bagian 14).
   ========================================================= */

// Daftar elemen yang diberi animasi. Mau menambah elemen? Tulis selector-nya di sini.
const SELECTOR_ANIMASI_MUNCUL = [
  ".bagian-kepala",
  ".teks-tentang p",
  ".fakta div",
  ".riwayat li",
  ".keahlian-kartu",
  "#proyek .karya-bingkai",
  ".karya-info",
  ".form-kontak",
  ".sertifikat",
  ".daftar-lompat li"
].join(", ");

function munculkanElemen(elemen) {
  elemen.classList.remove("menunggu");
  elemen.classList.add("muncul");
}

function siapkanAnimasiMuncul() {
  if (!("IntersectionObserver" in window) || kurangiGerakan) return;

  const pengamatMuncul = new IntersectionObserver(
    function (daftarLaporan) {
      daftarLaporan.forEach(function (laporan) {
        if (!laporan.isIntersecting) return;

        munculkanElemen(laporan.target);
        pengamatMuncul.unobserve(laporan.target); // cukup sekali
      });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );

  document.querySelectorAll(SELECTOR_ANIMASI_MUNCUL).forEach(function (elemen) {
    // Elemen yang sudah terlihat saat halaman dibuka tidak perlu menunggu
    if (elemen.getBoundingClientRect().top < window.innerHeight) return;

    // Jeda bergantian: elemen ke-1 tanpa jeda, ke-2 jeda 90ms, dst. (berulang tiap 4)
    const nomorUrut = Array.prototype.indexOf.call(elemen.parentNode.children, elemen);
    elemen.style.setProperty("--jeda", (nomorUrut % 4) * 90 + "ms");

    elemen.classList.add("menunggu");
    pengamatMuncul.observe(elemen);
  });
}

siapkanAnimasiMuncul();


/* =========================================================
   8. EFEK PARALAKS
   Foto beranda, teks beranda, dan gambar proyek bergeser sedikit
   dengan kecepatan berbeda saat halaman digulir, sehingga terasa berlapis.
   ========================================================= */
function siapkanParalaks() {
  if (kurangiGerakan) return;

  const fotoBeranda = document.querySelector(".beranda-foto > img");
  const isiBeranda = document.querySelector(".beranda-isi");
  const gambarProyek = document.querySelectorAll("#proyek .karya-layar img");

  // Halaman tanpa elemen-elemen ini (misalnya halaman sertifikat) tidak perlu paralaks
  if (!fotoBeranda && !gambarProyek.length) return;

  let sudahDijadwalkan = false;

  function perbaruiPosisi() {
    sudahDijadwalkan = false;
    const gulir = window.scrollY;

    // Hanya dihitung selama beranda masih terlihat
    if (fotoBeranda && gulir < window.innerHeight * 1.5) {
      fotoBeranda.style.translate = "0 " + gulir * 0.12 + "px";
      isiBeranda.style.translate = "0 " + gulir * -0.06 + "px";
    }

    gambarProyek.forEach(function (gambar) {
      const kotak = gambar.parentNode.getBoundingClientRect();
      const jarakDariTengah = kotak.top + kotak.height / 2 - window.innerHeight / 2;
      gambar.style.translate = "0 " + jarakDariTengah * -0.04 + "px";
    });
  }

  // Gulir bisa terjadi puluhan kali per detik. requestAnimationFrame membatasi
  // perhitungan menjadi satu kali per bingkai supaya tetap ringan.
  window.addEventListener("scroll", function () {
    if (sudahDijadwalkan) return;
    sudahDijadwalkan = true;
    requestAnimationFrame(perbaruiPosisi);
  }, { passive: true });
}

siapkanParalaks();


/* =========================================================
   9. LAYAR MUAT (ANIMASI PEMBUKA)
   Langkahnya:
   1. Angka dan garis bergerak dari 0 ke 100 selama DURASI_MUAT.
   2. Kalau halaman belum selesai dimuat, angka berhenti di 99 dan menunggu.
   3. Setelah 100, layar naik ke atas lalu dihapus dari halaman.
   Layar hanya tampil sekali per kunjungan. Tanda "sudah tampil" disimpan di sessionStorage.
   ========================================================= */
const DURASI_MUAT = 1800;  // lama angka berjalan dari 0 ke 100 (milidetik). Mau lebih cepat? Kecilkan.

function jalankanLayarMuat() {
  const layar = document.querySelector(".layar-muat");
  if (!layar) return; // halaman ini tidak punya layar muat (misalnya halaman sertifikat)

  // Pengguna memilih "kurangi gerakan": langsung buka tanpa animasi
  if (kurangiGerakan) {
    elemenHtml.classList.remove("memuat");
    layar.remove();
    return;
  }

  const angka = layar.querySelector(".muat-angka");
  const isiGaris = layar.querySelector(".muat-isi");
  let waktuMulai = null;
  let halamanSiap = document.readyState === "complete";

  // Catat bahwa layar muat sudah tampil, supaya tidak muncul lagi di kunjungan ini
  try {
    sessionStorage.setItem("sudahMuat", "ya");
  } catch (galat) {
    // Penyimpanan diblokir. Tidak masalah, layar muat akan tampil lagi lain kali.
  }

  window.addEventListener("load", function () {
    halamanSiap = true;
  });

  // Menaikkan layar, lalu menghapusnya setelah animasi naik selesai
  function bukaLayar() {
    layar.classList.add("selesai");
    elemenHtml.classList.remove("memuat"); // gulir halaman aktif lagi

    setTimeout(function () {
      layar.remove();
    }, 1100);
  }

  // Dipanggil di setiap bingkai animasi
  function gerakkan(waktu) {
    if (waktuMulai === null) waktuMulai = waktu;

    // kemajuan: 0 sampai 1 sesuai waktu berjalan
    const kemajuan = Math.min((waktu - waktuMulai) / DURASI_MUAT, 1);

    // Gerak melambat di akhir (supaya terasa halus)
    let tampil = 1 - Math.pow(1 - kemajuan, 3);

    // Halaman belum siap? Tahan di 99
    if (!halamanSiap) tampil = Math.min(tampil, 0.99);

    angka.textContent = Math.round(tampil * 100);
    isiGaris.style.transform = "scaleX(" + tampil + ")";

    if (kemajuan < 1 || !halamanSiap) {
      requestAnimationFrame(gerakkan);
    } else {
      setTimeout(bukaLayar, 300); // jeda sebentar di 100 sebelum naik
    }
  }

  requestAnimationFrame(gerakkan);
}

jalankanLayarMuat();


/* Scrollbar kotak-kotak dengan persentase, menggantikan scrollbar asli (khusus mouse) */
(function () {
  const bar = document.createElement("div");
  bar.className = "gulir";
  bar.setAttribute("aria-hidden", "true");   // roda mouse dan keyboard tetap menggulir seperti biasa
  bar.innerHTML = '<div class="gulir-pegangan"><span></span></div>';
  document.body.append(bar);
  document.documentElement.classList.add("gulir-kustom");
  const pegangan = bar.firstChild;

  function jarakGulir() { return document.documentElement.scrollHeight - window.innerHeight; }

  function perbarui() {
    const jarak = jarakGulir();
    const rasio = jarak > 0 ? Math.min(1, Math.max(0, window.scrollY / jarak)) : 0;
    bar.hidden = jarak <= 0;
    pegangan.style.top = rasio * (bar.clientHeight - pegangan.offsetHeight) + "px";
    pegangan.firstChild.textContent = Math.round(rasio * 100) + "%";
  }

  // Klik atau seret di mana saja pada bar
  function geser(e) {
    const rasio = (e.clientY - pegangan.offsetHeight / 2) / (bar.clientHeight - pegangan.offsetHeight);
    window.scrollTo({ top: rasio * jarakGulir(), behavior: "instant" });
  }
  bar.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    geser(e);
  });
  bar.addEventListener("pointermove", function (e) {
    if (bar.hasPointerCapture(e.pointerId)) geser(e);
  });

  window.addEventListener("scroll", perbarui, { passive: true });
  window.addEventListener("resize", perbarui);
  new ResizeObserver(perbarui).observe(document.body);
  perbarui();
})();


/* =========================================================
   10. KALENDER KONTRIBUSI GITHUB
   Data dari API publik (tanpa token), di-cache sekitar 1 jam oleh penyedianya.
   ========================================================= */
(async function () {
  const kalender = document.querySelector(".kontribusi");
  if (!kalender) return;
  const status = document.querySelector(".kontribusi-total");

  try {
    const balasan = await fetch("https://github-contributions-api.jogruber.de/v4/" + kalender.dataset.user + "?y=last");
    if (!balasan.ok) throw new Error(balasan.status);
    const hari = (await balasan.json()).contributions.sort((a, b) => a.date.localeCompare(b.date));
    const geser = new Date(hari[0].date).getUTCDay(); // 0 = Minggu
    let total = 0;

    hari.forEach(function (h, i) {
      const tanggal = new Date(h.date);
      const kolom = Math.floor((i + geser) / 7) + 1;
      total += h.count;

      const kotak = document.createElement("i");
      kotak.dataset.level = h.level;
      kotak.title = h.count + " kontribusi, " + h.date;
      kotak.style.gridArea = (tanggal.getUTCDay() + 2) + " / " + kolom;
      kalender.append(kotak);

      if (tanggal.getUTCDate() === 1) {
        const bulan = document.createElement("span");
        bulan.textContent = tanggal.toLocaleDateString("id-ID", { month: "short", timeZone: "UTC" });
        bulan.style.gridArea = "1 / " + kolom;
        kalender.append(bulan);
      }
    });

    status.textContent = total + " kontribusi dalam setahun terakhir";
    kalender.setAttribute("aria-label", "Kalender kontribusi GitHub: " + status.textContent);
    kalender.scrollLeft = kalender.scrollWidth; // di HP, tampilkan minggu terbaru dulu
  } catch (galat) {
    status.textContent = "Data kontribusi belum bisa dimuat. Silakan lihat langsung di profil GitHub.";
    kalender.hidden = true;
  }
})();


/* =========================================================
   11. ISIAN CAIR PADA NAMA BESAR
   Salinan huruf berwarna penuh ditumpuk di atas huruf bergaris,
   lalu dipotong berbentuk gumpalan yang mengikuti kursor atau jari.
   ========================================================= */
(function () {
  const nama = document.querySelector(".beranda-nama");
  if (!nama) return;

  const isian = document.createElement("span");
  isian.className = "nama-isian";
  isian.append(...Array.from(nama.children, (huruf) => huruf.cloneNode(true)));
  nama.append(isian);
  nama.classList.add("cair");

  let x = 0, y = 0, tujuanX = 0, tujuanY = 0, jari = 0, aktif = false, bingkai = 0;

  function gambar(waktu) {
    const tujuanJari = aktif ? nama.offsetHeight * 0.48 : 0;
    const laju = kurangiGerakan ? 1 : 0.12; // makin kecil, makin lambat mengekor
    x += (tujuanX - x) * laju;
    y += (tujuanY - y) * laju;
    jari += (tujuanJari - jari) * laju;

    if (!aktif && jari < 1) {
      isian.style.clipPath = "circle(0)";
      bingkai = 0;
      return;
    }

    const detik = kurangiGerakan ? 0 : waktu / 1000;
    const titik = [];
    for (let i = 0; i < 48; i++) {
      const sudut = (i / 48) * Math.PI * 2;
      const r = jari * (1 + 0.1 * Math.sin(sudut * 3 + detik * 3) + 0.07 * Math.sin(sudut * 5 - detik * 4));
      titik.push((x + Math.cos(sudut) * r).toFixed(1) + " " + (y + Math.sin(sudut) * r).toFixed(1));
    }
    isian.style.clipPath = 'path("M' + titik.join("L") + 'Z")';
    bingkai = requestAnimationFrame(gambar);
  }

  function ikuti(kejadian) {
    const kotak = nama.getBoundingClientRect();
    tujuanX = kejadian.clientX - kotak.left;
    tujuanY = kejadian.clientY - kotak.top;
    if (!aktif && jari < 1) { x = tujuanX; y = tujuanY; } // mulai tepat di kursor
    aktif = true;
    if (!bingkai) bingkai = requestAnimationFrame(gambar);
  }

  function lepas() { aktif = false; }

  nama.addEventListener("pointermove", ikuti);
  nama.addEventListener("pointerdown", ikuti);
  nama.addEventListener("pointerleave", lepas);
  nama.addEventListener("pointercancel", lepas);
})();
