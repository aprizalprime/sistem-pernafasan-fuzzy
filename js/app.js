/**
 * app.js
 * ----------------------------------------------------------------------------
 * Logika antarmuka aplikasi:
 *  - Halaman skrining : membangun 19 slider, memperbarui nilai, validasi input
 *  - Halaman hasil    : membaca localStorage, merender ranking penyakit
 *
 * Hasil deteksi dikirim antar halaman melalui localStorage dengan key
 * "hasilFuzzy". Tidak ada backend.
 * ----------------------------------------------------------------------------
 */

(function () {
  "use strict";

  const STORAGE_KEY = "hasilFuzzy";

  /* ------------------------------------------------------------------------
   * UTILITAS
   * ------------------------------------------------------------------------ */

  /**
   * Membuat elemen DOM dengan class dan teks opsional.
   */
  function buatElemen(tag, className, teks) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (teks !== undefined && teks !== null) node.textContent = String(teks);
    return node;
  }

  /**
   * Format angka menjadi persentase gaya Indonesia, mis. 79.3 -> "79,3%".
   */
  function formatPersen(nilai) {
    const angka = Number(nilai) || 0;
    return angka.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }) + "%";
  }

  /**
   * Format timestamp ISO menjadi tanggal yang mudah dibaca.
   */
  function formatWaktu(isoString) {
    if (!isoString) return "";
    const tanggal = new Date(isoString);
    if (Number.isNaN(tanggal.getTime())) return "";

    try {
      return tanggal.toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short"
      });
    } catch (error) {
      return tanggal.toLocaleString("id-ID");
    }
  }

  /**
   * Mengambil nama penyakit dari kode, dengan fallback ke data yang tersimpan.
   */
  function namaPenyakit(kode, fallback) {
    const data = PENYAKIT.find(function (item) {
      return item.kode === kode;
    });
    return data ? data.nama : (fallback || kode);
  }

  /* ------------------------------------------------------------------------
   * HALAMAN SKRINING
   * ------------------------------------------------------------------------ */

  function initSkrining() {
    const daftarGejala = document.getElementById("daftar-gejala");
    if (!daftarGejala) return;

    const teksProgres = document.getElementById("progres-teks");
    const barProgres = document.getElementById("progres-bar");
    const tombolReset = document.getElementById("btn-reset");
    const tombolDeteksi = document.getElementById("btn-deteksi");

    const semuaInput = [];

    /**
     * Memperbarui tampilan satu slider (badge nilai + progress track).
     */
    function perbaruiSlider(input, badge) {
      const nilai = Number(input.value) || 0;
      badge.textContent = String(nilai);
      input.style.setProperty("--val", nilai + "%");
      input.setAttribute("aria-valuetext", nilai + " dari 100");
    }

    /**
     * Memperbarui indikator jumlah gejala yang sudah diisi (> 0).
     */
    function perbaruiProgres() {
      const terisi = semuaInput.filter(function (input) {
        return Number(input.value) > 0;
      }).length;
      const total = semuaInput.length;

      if (teksProgres) teksProgres.textContent = terisi + " / " + total;
      if (barProgres) {
        const persen = total > 0 ? (terisi / total) * 100 : 0;
        barProgres.style.width = persen + "%";
      }
    }

    /**
     * Membangun satu baris slider untuk sebuah gejala.
     */
    function buatBarisGejala(gejala) {
      const item = buatElemen("div", "gejala-item");

      const kepala = buatElemen("div", "gejala-head");
      const label = buatElemen("label", "gejala-label");
      label.htmlFor = "input-" + gejala.kode;

      label.appendChild(buatElemen("span", "kode-chip", gejala.kode));
      label.appendChild(buatElemen("span", "gejala-nama", gejala.nama));

      const badge = buatElemen("span", "nilai-badge", "0");
      badge.id = "nilai-" + gejala.kode;

      kepala.appendChild(label);
      kepala.appendChild(badge);

      const input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.step = "1";
      input.value = "0";
      input.id = "input-" + gejala.kode;
      input.className = "slider-gejala";
      input.dataset.kode = gejala.kode;
      input.setAttribute("aria-label", gejala.nama + ", skala 0 sampai 100");
      input.setAttribute("aria-valuetext", "0 dari 100");
      input.style.setProperty("--val", "0%");

      input.addEventListener("input", function () {
        perbaruiSlider(input, badge);
        perbaruiProgres();
      });

      semuaInput.push(input);

      item.appendChild(kepala);
      item.appendChild(input);
      return item;
    }

    GEJALA.forEach(function (gejala) {
      daftarGejala.appendChild(buatBarisGejala(gejala));
    });

    perbaruiProgres();

    if (tombolReset) {
      tombolReset.addEventListener("click", function () {
        semuaInput.forEach(function (input) {
          input.value = "0";
          const badge = document.getElementById("nilai-" + input.dataset.kode);
          if (badge) perbaruiSlider(input, badge);
        });
        perbaruiProgres();
      });
    }

    if (tombolDeteksi) {
      tombolDeteksi.addEventListener("click", function () {
        const input = {};
        semuaInput.forEach(function (slider) {
          input[slider.dataset.kode] = Number(slider.value) || 0;
        });

        const adaGejala = Object.keys(input).some(function (kode) {
          return input[kode] > 0;
        });

        if (!adaGejala) {
          window.alert(
            "Isi minimal satu gejala dengan nilai lebih dari 0 sebelum melakukan deteksi."
          );
          return;
        }

        const hasil = {
          timestamp: new Date().toISOString(),
          input: input,
          ranking: diagnosa(input)
        };

        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hasil));
        } catch (error) {
          window.alert(
            "Hasil tidak dapat disimpan di browser ini. Pastikan penyimpanan lokal (localStorage) diizinkan."
          );
          return;
        }

        window.location.href = "hasil.html";
      });
    }
  }

  /* ------------------------------------------------------------------------
   * HALAMAN HASIL
   * ------------------------------------------------------------------------ */

  /**
   * Membaca dan memvalidasi data hasil dari localStorage.
   */
  function bacaHasil() {
    try {
      const mentah = window.localStorage.getItem(STORAGE_KEY);
      if (!mentah) return null;

      const data = JSON.parse(mentah);
      if (!data || !Array.isArray(data.ranking) || data.ranking.length === 0) {
        return null;
      }

      return data;
    } catch (error) {
      return null;
    }
  }

  /**
   * Mengarahkan pengguna ke halaman skrining bila hasil tidak tersedia.
   */
  function arahkanKeSkrining() {
    window.location.replace("skrining.html");
  }

  /**
   * Merender kartu ranking hasil deteksi.
   */
  function renderRanking(ranking, adaIndikasi) {
    const wadah = document.getElementById("daftar-hasil");
    if (!wadah) return;

    wadah.textContent = "";
    const daftarBar = [];

    ranking.forEach(function (item, index) {
      const nilai = Math.max(0, Math.min(100, Number(item.nilai) || 0));
      const kategori = kategoriHasil(nilai);
      const terkuat = index === 0 && adaIndikasi;

      const kartu = buatElemen(
        "article",
        "result-card" + (terkuat ? " terkuat" : "")
      );

      const kepala = buatElemen("div", "result-head");

      const kiri = buatElemen("div", "result-title");
      kiri.appendChild(buatElemen("span", "rank-no", String(index + 1)));

      const blokJudul = buatElemen("div", "result-title-text");
      const judul = buatElemen("h3", "result-name", namaPenyakit(item.kode, item.nama));
      judul.appendChild(buatElemen("span", "kode-chip", item.kode));
      blokJudul.appendChild(judul);

      const meta = buatElemen("div", "result-meta");
      meta.appendChild(
        buatElemen(
          "span",
          "kategori-badge kategori-" + kategori.toLowerCase(),
          kategori
        )
      );
      if (terkuat) {
        meta.appendChild(buatElemen("span", "pill-terkuat", "Indikasi Terkuat"));
      }
      blokJudul.appendChild(meta);

      kiri.appendChild(blokJudul);
      kepala.appendChild(kiri);
      kepala.appendChild(buatElemen("div", "result-percent", formatPersen(nilai)));

      const bar = buatElemen("div", "result-bar");
      const jalur = buatElemen("div", "bar-track");
      jalur.setAttribute("role", "progressbar");
      jalur.setAttribute("aria-valuemin", "0");
      jalur.setAttribute("aria-valuemax", "100");
      jalur.setAttribute("aria-valuenow", nilai.toFixed(1));
      jalur.setAttribute("aria-label", "Tingkat keyakinan " + namaPenyakit(item.kode, item.nama));

      const isi = buatElemen("div", "bar-fill");
      jalur.appendChild(isi);
      bar.appendChild(jalur);

      kartu.appendChild(kepala);
      kartu.appendChild(bar);
      wadah.appendChild(kartu);

      daftarBar.push({ elemen: isi, nilai: nilai });
    });

    // Animasi lebar bar setelah elemen masuk ke DOM.
    window.requestAnimationFrame(function () {
      daftarBar.forEach(function (bar) {
        bar.elemen.style.width = bar.nilai + "%";
      });
    });
  }

  /**
   * Merender ringkasan gejala yang dilaporkan pengguna.
   */
  function renderRingkasanInput(input) {
    const kartu = document.getElementById("kartu-input");
    const wadah = document.getElementById("ringkasan-input");
    const jumlah = document.getElementById("jumlah-input");
    if (!kartu || !wadah) return;

    wadah.textContent = "";
    let terisi = 0;

    GEJALA.forEach(function (gejala) {
      const nilai = Math.max(0, Math.min(100, Number(input && input[gejala.kode]) || 0));
      if (nilai <= 0) return;

      terisi += 1;

      const chip = buatElemen("span", "gejala-chip");
      chip.appendChild(buatElemen("span", "kode-chip", gejala.kode));
      chip.appendChild(buatElemen("span", "gejala-chip-nama", gejala.nama));
      chip.appendChild(buatElemen("strong", "gejala-chip-nilai", String(nilai)));
      wadah.appendChild(chip);
    });

    if (terisi === 0) {
      kartu.hidden = true;
      return;
    }

    kartu.hidden = false;
    if (jumlah) jumlah.textContent = terisi + " gejala dilaporkan";
  }

  /**
   * Mengisi kartu ringkasan indikasi terkuat.
   */
  function renderRingkasanUtama(ranking, adaIndikasi) {
    const label = document.getElementById("ringkasan-label");
    const nama = document.getElementById("ringkasan-nama");
    const detail = document.getElementById("ringkasan-detail");
    if (!nama || !detail) return;

    if (!adaIndikasi) {
      if (label) label.textContent = "Hasil skrining";
      nama.textContent = "Belum ada indikasi kuat";
      detail.textContent =
        "Kombinasi gejala yang Anda masukkan belum memicu rule dengan keyakinan yang signifikan. Coba periksa kembali gejala yang terasa.";
      return;
    }

    if (label) label.textContent = "Indikasi terkuat";

    const utama = ranking[0];
    nama.textContent = namaPenyakit(utama.kode, utama.nama);
    detail.textContent =
      "Tingkat keyakinan " + formatPersen(utama.nilai) +
      " · Kategori " + kategoriHasil(Number(utama.nilai) || 0);
  }

  function initHasil() {
    const data = bacaHasil();

    if (!data) {
      arahkanKeSkrining();
      return;
    }

    const ranking = data.ranking
      .filter(function (item) {
        return item && typeof item === "object" && item.kode;
      })
      .map(function (item) {
        return {
          kode: item.kode,
          nama: namaPenyakit(item.kode, item.nama),
          nilai: Math.max(0, Math.min(100, Number(item.nilai) || 0))
        };
      })
      .sort(function (a, b) {
        return b.nilai - a.nilai;
      });

    if (ranking.length === 0) {
      arahkanKeSkrining();
      return;
    }

    const adaIndikasi = ranking[0].nilai > 0;

    renderRingkasanUtama(ranking, adaIndikasi);
    renderRanking(ranking, adaIndikasi);
    renderRingkasanInput(data.input);

    const waktu = document.getElementById("waktu-hasil");
    const waktuTeks = formatWaktu(data.timestamp);
    if (waktu && waktuTeks) {
      waktu.textContent = "Dihitung pada " + waktuTeks;
    }
  }

  /* ------------------------------------------------------------------------
   * INISIALISASI
   * ------------------------------------------------------------------------ */

  document.addEventListener("DOMContentLoaded", function () {
    const halaman = document.body.dataset.page;

    if (halaman === "skrining") {
      initSkrining();
    } else if (halaman === "hasil") {
      initHasil();
    }
  });
})();
