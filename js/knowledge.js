/**
 * knowledge.js
 * ----------------------------------------------------------------------------
 * Basis pengetahuan sistem deteksi dini penyakit pernapasan.
 *
 * Berisi:
 *  - Data 5 penyakit (P01 - P05)
 *  - Data 19 gejala (G01 - G19)
 *  - Himpunan fuzzy input (ringan, sedang, berat)
 *  - Himpunan fuzzy output (rendah, sedang, tinggi)
 *  - Rule base Mamdani (R01 - R27)
 *
 * File ini harus dimuat SEBELUM fuzzy.js.
 * ----------------------------------------------------------------------------
 */

/* --------------------------------------------------------------------------
 * 1. DATA PENYAKIT
 * -------------------------------------------------------------------------- */
const PENYAKIT = [
  { kode: "P01", nama: "Asma" },
  { kode: "P02", nama: "PPOK (Paru Obstruktif Kronis)" },
  { kode: "P03", nama: "FPI (Fibrosis Paru Idiopatik)" },
  { kode: "P04", nama: "Bronkiektasis" },
  { kode: "P05", nama: "Sarkoidosis" }
];

/* --------------------------------------------------------------------------
 * 2. DATA GEJALA
 * Urutan array dipakai untuk menampilkan slider pada halaman skrining.
 * -------------------------------------------------------------------------- */
const GEJALA = [
  { kode: "G01", nama: "Sesak napas" },
  { kode: "G02", nama: "Batuk kronis" },
  { kode: "G03", nama: "Mengi (wheezing)" },
  { kode: "G04", nama: "Produksi lendir berlebih" },
  { kode: "G05", nama: "Nyeri dada" },
  { kode: "G06", nama: "Batuk berdarah (hemoptisis)" },
  { kode: "G07", nama: "Batuk berdahak" },
  { kode: "G08", nama: "Demam berulang" },
  { kode: "G09", nama: "Kelelahan ekstrem" },
  { kode: "G10", nama: "Penurunan berat badan" },
  { kode: "G11", nama: "Nafas berbunyi" },
  { kode: "G12", nama: "Dada terasa tertekan" },
  { kode: "G13", nama: "Sulit tidur karena batuk" },
  { kode: "G14", nama: "Riwayat merokok" },
  { kode: "G15", nama: "Paparan debu/asap" },
  { kode: "G16", nama: "Jari tabuh (clubbing)" },
  { kode: "G17", nama: "Sianosis (kebiruan)" },
  { kode: "G18", nama: "Nyeri sendi" },
  { kode: "G19", nama: "Ruam kulit" }
];

/* --------------------------------------------------------------------------
 * 3. HIMPUNAN FUZZY INPUT
 * Domain setiap gejala: 0 - 100.
 *  - Ringan : trapesium (0, 0, 25, 50)
 *  - Sedang : segitiga   (25, 50, 75)
 *  - Berat  : trapesium (50, 75, 100, 100)
 * -------------------------------------------------------------------------- */
const HIMPUNAN_INPUT = {
  ringan: { tipe: "trapesium", a: 0, b: 0, c: 25, d: 50 },
  sedang: { tipe: "segitiga", a: 25, b: 50, c: 75 },
  berat: { tipe: "trapesium", a: 50, b: 75, c: 100, d: 100 }
};

/* --------------------------------------------------------------------------
 * 4. HIMPUNAN FUZZY OUTPUT
 * Domain derajat keyakinan setiap penyakit: 0 - 100.
 *  - Rendah : trapesium (0, 0, 25, 50)
 *  - Sedang : segitiga   (25, 50, 75)
 *  - Tinggi : trapesium (50, 75, 100, 100)
 * -------------------------------------------------------------------------- */
const HIMPUNAN_OUTPUT = {
  rendah: { tipe: "trapesium", a: 0, b: 0, c: 25, d: 50 },
  sedang: { tipe: "segitiga", a: 25, b: 50, c: 75 },
  tinggi: { tipe: "trapesium", a: 50, b: 75, c: 100, d: 100 }
};

/* --------------------------------------------------------------------------
 * 5. RULE BASE MAMDANI (27 RULE)
 * Format: IF [gejala] [kategori] AND ... THEN [penyakit] [kategori output]
 * Operator AND direpresentasikan dengan MIN saat evaluasi rule.
 * -------------------------------------------------------------------------- */
const RULES = [
  /* ------------------------------- ASMA (P01) ------------------------------ */
  { id: "R01", penyakit: "P01", antecedent: { G01: "berat", G03: "berat" }, consequent: "tinggi" },
  { id: "R02", penyakit: "P01", antecedent: { G01: "sedang", G03: "sedang" }, consequent: "sedang" },
  { id: "R03", penyakit: "P01", antecedent: { G03: "berat", G11: "berat" }, consequent: "tinggi" },
  { id: "R04", penyakit: "P01", antecedent: { G12: "sedang", G03: "sedang" }, consequent: "sedang" },
  { id: "R05", penyakit: "P01", antecedent: { G13: "berat", G01: "berat" }, consequent: "tinggi" },
  { id: "R06", penyakit: "P01", antecedent: { G15: "berat", G03: "sedang" }, consequent: "sedang" },

  /* ------------------------------- PPOK (P02) ------------------------------ */
  { id: "R07", penyakit: "P02", antecedent: { G02: "berat", G07: "berat" }, consequent: "tinggi" },
  { id: "R08", penyakit: "P02", antecedent: { G01: "berat", G04: "berat" }, consequent: "tinggi" },
  { id: "R09", penyakit: "P02", antecedent: { G14: "berat", G02: "sedang" }, consequent: "sedang" },
  { id: "R10", penyakit: "P02", antecedent: { G16: "sedang", G01: "sedang" }, consequent: "sedang" },
  { id: "R11", penyakit: "P02", antecedent: { G17: "berat", G01: "berat" }, consequent: "tinggi" },
  { id: "R12", penyakit: "P02", antecedent: { G14: "berat", G15: "berat" }, consequent: "tinggi" },

  /* -------------------------------- FPI (P03) ------------------------------ */
  { id: "R13", penyakit: "P03", antecedent: { G01: "berat", G09: "berat" }, consequent: "tinggi" },
  { id: "R14", penyakit: "P03", antecedent: { G02: "sedang", G10: "berat" }, consequent: "sedang" },
  { id: "R15", penyakit: "P03", antecedent: { G16: "berat", G01: "berat" }, consequent: "tinggi" },
  { id: "R16", penyakit: "P03", antecedent: { G09: "sedang", G15: "sedang" }, consequent: "sedang" },
  { id: "R17", penyakit: "P03", antecedent: { G05: "sedang", G09: "sedang" }, consequent: "sedang" },

  /* --------------------------- BRONKIEKTASIS (P04) ------------------------- */
  { id: "R18", penyakit: "P04", antecedent: { G02: "berat", G07: "berat" }, consequent: "tinggi" },
  { id: "R19", penyakit: "P04", antecedent: { G06: "berat", G04: "berat" }, consequent: "tinggi" },
  { id: "R20", penyakit: "P04", antecedent: { G08: "sedang", G07: "sedang" }, consequent: "sedang" },
  { id: "R21", penyakit: "P04", antecedent: { G05: "sedang", G02: "sedang" }, consequent: "sedang" },
  { id: "R22", penyakit: "P04", antecedent: { G06: "sedang", G02: "sedang" }, consequent: "sedang" },

  /* ----------------------------- SARKOIDOSIS (P05) ------------------------- */
  { id: "R23", penyakit: "P05", antecedent: { G18: "berat", G19: "berat" }, consequent: "tinggi" },
  { id: "R24", penyakit: "P05", antecedent: { G05: "sedang", G09: "sedang" }, consequent: "sedang" },
  { id: "R25", penyakit: "P05", antecedent: { G10: "sedang", G02: "sedang" }, consequent: "sedang" },
  { id: "R26", penyakit: "P05", antecedent: { G18: "sedang", G08: "sedang" }, consequent: "sedang" },
  { id: "R27", penyakit: "P05", antecedent: { G09: "berat", G10: "sedang" }, consequent: "sedang" }
];
