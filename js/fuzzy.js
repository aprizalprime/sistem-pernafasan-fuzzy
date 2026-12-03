/**
 * fuzzy.js
 * ----------------------------------------------------------------------------
 * Mesin inferensi Fuzzy Mamdani untuk sistem deteksi dini penyakit pernapasan.
 *
 * Alur inferensi:
 *   1. Fuzzifikasi   : nilai gejala (0-100) -> derajat ringan/sedang/berat
 *   2. Rule evaluation: alpha = MIN(derajat antecedent) untuk setiap rule
 *   3. Agregasi      : MAX(alpha) per penyakit per kategori output
 *   4. Defuzzifikasi : metode centroid pada domain output 0-100
 *
 * File ini bergantung pada knowledge.js (harus dimuat lebih dahulu).
 * ----------------------------------------------------------------------------
 */

/**
 * Fungsi keanggotaan segitiga.
 * @param {number} x Nilai crisp
 * @param {number} a Titik awal (kaki kiri)
 * @param {number} b Titik puncak
 * @param {number} c Titik akhir (kaki kanan)
 * @returns {number} Derajat keanggotaan 0-1
 */
function segitiga(x, a, b, c) {
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  if (x < b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

/**
 * Fungsi keanggotaan trapesium.
 * @param {number} x Nilai crisp
 * @param {number} a Titik awal
 * @param {number} b Awal bahu datar
 * @param {number} c Akhir bahu datar
 * @param {number} d Titik akhir
 * @returns {number} Derajat keanggotaan 0-1
 */
function trapesium(x, a, b, c, d) {
  if (x <= a || x >= d) return 0;
  if (x >= b && x <= c) return 1;
  if (x < b) return (x - a) / (b - a);
  return (d - x) / (d - c);
}

/**
 * Menghitung derajat keanggotaan sebuah nilai terhadap definisi himpunan fuzzy.
 * @param {number} x Nilai crisp
 * @param {{tipe: string, a: number, b: number, c: number, d?: number}} himpunan
 * @returns {number} Derajat keanggotaan 0-1
 */
function derajatKeanggotaan(x, himpunan) {
  if (himpunan.tipe === "segitiga") {
    return segitiga(x, himpunan.a, himpunan.b, himpunan.c);
  }
  return trapesium(x, himpunan.a, himpunan.b, himpunan.c, himpunan.d);
}

/**
 * Fuzzifikasi satu nilai gejala.
 * Nilai di luar domain 0-100 akan dijepit (clamping) agar aman.
 * @param {number} nilai Nilai gejala 0-100
 * @returns {{ringan: number, sedang: number, berat: number}}
 */
function fuzzifikasi(nilai) {
  const bersih = Math.min(100, Math.max(0, Number(nilai) || 0));
  const hasil = {};

  Object.keys(HIMPUNAN_INPUT).forEach(function (nama) {
    hasil[nama] = derajatKeanggotaan(bersih, HIMPUNAN_INPUT[nama]);
  });

  return hasil;
}

/**
 * Fuzzifikasi seluruh gejala yang dipakai sistem.
 * @param {Object<string, number>} input Nilai gejala, mis. { G01: 80, G03: 70 }
 * @returns {Object<string, {ringan: number, sedang: number, berat: number}>}
 */
function fuzzifikasiSemua(input) {
  const hasil = {};

  GEJALA.forEach(function (gejala) {
    hasil[gejala.kode] = fuzzifikasi(input ? input[gejala.kode] : 0);
  });

  return hasil;
}

/**
 * Evaluasi seluruh rule dengan operator AND = MIN.
 * alpha rule = nilai minimum dari derajat antecedent-nya.
 * @param {Object} inputFuzzy Hasil fuzzifikasiSemua()
 * @returns {Array} Salinan rule yang telah memiliki nilai alpha
 */
function evaluasiRule(inputFuzzy) {
  return RULES.map(function (rule) {
    const derajatAntecedent = Object.keys(rule.antecedent).map(function (kodeGejala) {
      const kategori = rule.antecedent[kodeGejala];
      const himpunan = inputFuzzy[kodeGejala];
      return himpunan ? himpunan[kategori] : 0;
    });

    const alpha = derajatAntecedent.length > 0
      ? Math.min.apply(null, derajatAntecedent)
      : 0;

    return {
      id: rule.id,
      penyakit: rule.penyakit,
      consequent: rule.consequent,
      alpha: alpha
    };
  });
}

/**
 * Agregasi rule per penyakit menggunakan operator MAX.
 * Menghasilkan derajat untuk tiap kategori output (rendah/sedang/tinggi).
 * @param {Array} ruleTernilai Hasil evaluasiRule()
 * @returns {Object<string, {rendah: number, sedang: number, tinggi: number}>}
 */
function agregasiPerPenyakit(ruleTernilai) {
  const agregasi = {};

  PENYAKIT.forEach(function (penyakit) {
    agregasi[penyakit.kode] = { rendah: 0, sedang: 0, tinggi: 0 };
  });

  ruleTernilai.forEach(function (rule) {
    const kelompok = agregasi[rule.penyakit];
    if (!kelompok) return;

    if (rule.alpha > kelompok[rule.consequent]) {
      kelompok[rule.consequent] = rule.alpha;
    }
  });

  return agregasi;
}

/**
 * Defuzzifikasi centroid.
 * Untuk setiap titik x pada domain 0-100:
 *   mu(x) = MAX( MIN(agregasi.rendah, output.rendah(x)),
 *                MIN(agregasi.sedang, output.sedang(x)),
 *                MIN(agregasi.tinggi, output.tinggi(x)) )
 * lalu hitung pusat massa: sum(x * mu) / sum(mu).
 * @param {{rendah: number, sedang: number, tinggi: number}} agregasi
 * @returns {number} Nilai crisp 0-100
 */
function defuzzifikasiCentroid(agregasi) {
  let pembilang = 0;
  let penyebut = 0;

  for (let x = 0; x <= 100; x += 1) {
    const muRendah = Math.min(
      agregasi.rendah,
      derajatKeanggotaan(x, HIMPUNAN_OUTPUT.rendah)
    );
    const muSedang = Math.min(
      agregasi.sedang,
      derajatKeanggotaan(x, HIMPUNAN_OUTPUT.sedang)
    );
    const muTinggi = Math.min(
      agregasi.tinggi,
      derajatKeanggotaan(x, HIMPUNAN_OUTPUT.tinggi)
    );

    const mu = Math.max(muRendah, muSedang, muTinggi);

    pembilang += x * mu;
    penyebut += mu;
  }

  return penyebut === 0 ? 0 : pembilang / penyebut;
}

/**
 * Menentukan kategori hasil berdasarkan nilai crisp.
 * @param {number} nilai Nilai 0-100
 * @returns {"Tinggi"|"Sedang"|"Rendah"}
 */
function kategoriHasil(nilai) {
  if (nilai >= 75) return "Tinggi";
  if (nilai >= 45) return "Sedang";
  return "Rendah";
}

/**
 * Fungsi utama inferensi Fuzzy Mamdani.
 * Menjalankan fuzzifikasi -> evaluasi rule -> agregasi -> defuzzifikasi,
 * lalu mengembalikan ranking seluruh penyakit secara menurun.
 *
 * @param {Object<string, number>} input Nilai gejala, mis. { G01: 80, G03: 70 }
 * @returns {Array<{kode: string, nama: string, nilai: number, kategori: string}>}
 */
function diagnosa(input) {
  const inputFuzzy = fuzzifikasiSemua(input);
  const ruleTernilai = evaluasiRule(inputFuzzy);
  const agregasi = agregasiPerPenyakit(ruleTernilai);

  const ranking = PENYAKIT.map(function (penyakit) {
    const nilaiMentah = defuzzifikasiCentroid(agregasi[penyakit.kode]);

    return {
      kode: penyakit.kode,
      nama: penyakit.nama,
      nilai: Math.round(nilaiMentah * 100) / 100,
      kategori: kategoriHasil(nilaiMentah)
    };
  });

  ranking.sort(function (a, b) {
    return b.nilai - a.nilai;
  });

  return ranking;
}
