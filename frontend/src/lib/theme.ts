import type { MetricKey } from "./api";

/** Warna cluster (sudah divalidasi: lightness, chroma, separasi buta warna, kontras). */
export const CLUSTER_COLORS = ["#F4D35E", "#4096D8", "#2D5F96"] as const;

export const C = {
  navy: "#0F2A44",
  navy700: "#2D5F96",
  brand: "#1F63C6",
  brandSoft: "#C3D7F4",
  sky: "#4096D8",
  amber: "#F4D35E",
  ink: "#13202E",
  ink2: "#4B5A6A",
  ink3: "#7A8796",
  line: "#E2E7ED",
  grid: "#EEF1F5",
  surface: "#FFFFFF",
};

export const METRICS: Record<MetricKey, { label: string; unit: string; digits: number; warm?: boolean }> = {
  suhu_C: { label: "Suhu", unit: "°C", digits: 1, warm: true },
  kelembapan: { label: "Kelembapan", unit: "%", digits: 0 },
  kecepatan_angin: { label: "Kecepatan Angin", unit: "m/s", digits: 2 },
  tutupan_awan: { label: "Tutupan Awan", unit: "%", digits: 0 },
  tekanan: { label: "Tekanan Udara", unit: "hPa", digits: 0 },
};
export const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

export const fmt = (v: number | undefined, d = 1) =>
  v === undefined || Number.isNaN(v)
    ? "-"
    : v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

export const fmtMetric = (m: MetricKey, v: number | undefined) => `${fmt(v, METRICS[m].digits)} ${METRICS[m].unit}`;

export const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** Ramp sekuensial satu hue (terang -> gelap). Suhu memakai kuning, metrik lain memakai biru. */
const RAMPS = {
  warm: ["#FAF0CA", "#F7E29A", "#F4D35E", "#D8B13A", "#A9861A"],
  cool: ["#E3EFFA", "#A9CCEC", "#6AA6DC", "#3478BC", "#1A4778"],
};

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rampColor(metric: MetricKey, t: number) {
  const ramp = METRICS[metric].warm ? RAMPS.warm : RAMPS.cool;
  const x = Math.min(Math.max(t, 0), 1) * (ramp.length - 1);
  const i = Math.min(Math.floor(x), ramp.length - 2);
  const f = x - i;
  const a = hexToRgb(ramp[i]!);
  const b = hexToRgb(ramp[i + 1]!);
  const c = a.map((v, j) => Math.round(v + (b[j]! - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
export const rampStops = (metric: MetricKey) => (METRICS[metric].warm ? RAMPS.warm : RAMPS.cool);

/**
 * Batas kelas warna peta per metrik (5 kelas). Dipilih dari sebaran data agar tiap kelas berisi
 * cukup banyak titik, dan dibulatkan supaya mudah dibaca di legenda.
 */
export const METRIC_BREAKS: Record<MetricKey, number[]> = {
  suhu_C: [22, 25, 28, 31],
  kelembapan: [55, 65, 75, 85],
  kecepatan_angin: [1, 2, 4, 6],
  tutupan_awan: [20, 40, 60, 80],
  tekanan: [1011, 1013, 1015, 1017],
};

export function binIndex(metric: MetricKey, v: number) {
  const b = METRIC_BREAKS[metric];
  let i = 0;
  while (i < b.length && v >= b[i]!) i++;
  return i;
}

export const binColor = (metric: MetricKey, v: number) => rampStops(metric)[binIndex(metric, v)]!;

/** Label rentang tiap kelas, mis. "< 22", "22 – 25", "≥ 31". */
export function binLabels(metric: MetricKey) {
  const b = METRIC_BREAKS[metric];
  const f = (x: number) => x.toLocaleString("id-ID");
  return [`< ${f(b[0]!)}`, ...b.slice(0, -1).map((x, i) => `${f(x)} – ${f(b[i + 1]!)}`), `≥ ${f(b[b.length - 1]!)}`];
}

/** Opsi dasar ECharts agar seluruh grafik konsisten. */
export const baseChart = {
  textStyle: { fontFamily: "Plus Jakarta Sans, sans-serif", color: C.ink2 },
  grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
  tooltip: {
    backgroundColor: "#fff",
    borderColor: C.line,
    borderWidth: 1,
    padding: [8, 10],
    textStyle: { color: C.ink, fontSize: 12 },
    extraCssText: "box-shadow:0 6px 18px rgba(15,42,68,.12);border-radius:6px;",
  },
};

export const axisStyle = {
  axisLine: { lineStyle: { color: C.line } },
  axisTick: { show: false },
  axisLabel: { color: C.ink3, fontSize: 11 },
  splitLine: { lineStyle: { color: C.grid } },
  nameTextStyle: { color: C.ink3, fontSize: 11 },
};

/** Kamus variabel untuk halaman Data Overview. */
export const DICTIONARY: Record<string, string> = {
  tanggal: "Tanggal pengamatan",
  waktu: "Jam pengamatan",
  id_kecamatan: "Kode wilayah kecamatan (Kemendagri)",
  provinsi: "Nama provinsi",
  kecamatan: "Nama kecamatan",
  latitude: "Lintang titik pusat kecamatan (kolom asli: lat_asli)",
  longitude: "Bujur titik pusat kecamatan (kolom asli: lng_asli)",
  suhu_C: "Suhu udara saat pengamatan (°C)",
  suhu_min_C: "Suhu minimum (°C)",
  suhu_max_C: "Suhu maksimum (°C)",
  rentang_suhu: "Selisih suhu maksimum dan minimum (°C), dihitung ulang",
  "kelembapan_%": "Kelembapan relatif (%)",
  tekanan_hPa: "Tekanan udara permukaan laut (hPa)",
  cuaca: "Deskripsi kondisi cuaca",
  cuaca_numerik: "Kode numerik deskripsi cuaca",
  kategori_cuaca: "Kategori cuaca utama (Clear, Clouds, Rain)",
  kategori_cuaca_numerik: "Kode numerik kategori cuaca",
  kecepatan_angin_m_s: "Kecepatan angin (m/s)",
  arah_angin_derajat: "Arah datang angin (derajat)",
  "tutupan_awan_%": "Persentase tutupan awan (%)",
  visibility_m: "Jarak pandang (meter)",
};

/** Nama tampilan kolom dataset (dipakai di Daftar Variabel dan matriks korelasi). */
export const VAR_LABEL: Record<string, string> = {
  tanggal: "Tanggal",
  waktu: "Waktu",
  provinsi: "Provinsi",
  kecamatan: "Kecamatan",
  id_kecamatan: "ID Kecamatan",
  latitude: "Latitude",
  longitude: "Longitude",
  suhu_C: "Suhu",
  suhu_min_C: "Suhu Minimum",
  suhu_max_C: "Suhu Maksimum",
  "kelembapan_%": "Kelembapan",
  tekanan_hPa: "Tekanan Udara",
  cuaca: "Cuaca",
  kecepatan_angin_m_s: "Kecepatan Angin",
  arah_angin_derajat: "Arah Angin",
  "tutupan_awan_%": "Tutupan Awan",
  visibility_m: "Visibility",
};

/** Urutan kolom yang ditampilkan di Daftar Variabel; kolom turunan tidak ditampilkan. */
export const VAR_ORDER = Object.keys(VAR_LABEL);

/** Kolom turunan yang tidak ditampilkan di halaman Overview. */
export const HIDDEN_VARS = ["rentang_suhu", "cuaca_numerik", "kategori_cuaca", "kategori_cuaca_numerik"];

export const dtypeLabel = (d: string) => (d.startsWith("int") || d.startsWith("float") ? "Numerik" : d === "bool" ? "Boolean" : "String");

export const KATEGORI_LABEL: Record<string, string> = { Clear: "Cerah", Clouds: "Berawan", Rain: "Hujan" };
