import { useMemo, useState } from "react";
import { useMeta, useModel, usePca } from "../lib/api";
import { C, CLUSTER_COLORS, KATEGORI_LABEL, METRICS, axisStyle, baseChart, fmt } from "../lib/theme";
import { Chart, ClusterDot, ClusterLegend, ErrorBox, KpiStrip, Loading, PageHeader, Panel, PanelHeader, Section, Segmented, Table } from "../components/ui";

export default function Modelling() {
  const meta = useMeta();
  const model = useModel();
  const pca = usePca();
  const [idwP, setIdwP] = useState("2");

  const m = model.data;
  const pre = meta.data?.preprocessing;

  const elbowOption = useMemo(() => {
    if (!m) return {};
    return {
      ...baseChart,
      grid: { left: 4, right: 12, top: 16, bottom: 28, containLabel: true },
      tooltip: { ...baseChart.tooltip, trigger: "axis", formatter: (p: any[]) => `K = ${p[0].name}<br/>Inertia: <b>${fmt(p[0].value, 0)}</b>` },
      xAxis: { type: "category", data: m.elbow.map((e) => e.k), name: "Jumlah cluster (K)", nameLocation: "middle", nameGap: 26, ...axisStyle },
      yAxis: { type: "value", ...axisStyle, scale: true },
      series: [
        {
          type: "line",
          data: m.elbow.map((e) => e.inertia),
          lineStyle: { width: 2, color: C.navy700 },
          itemStyle: { color: C.navy700 },
          symbolSize: 7,
          markPoint: {
            symbol: "circle",
            symbolSize: 15,
            itemStyle: { color: "transparent", borderColor: C.amber, borderWidth: 2.5 },
            data: [{ coord: [String(m.k), m.elbow.find((e) => e.k === m.k)!.inertia] }],
            label: { show: false },
          },
        },
      ],
    };
  }, [m]);

  const silOption = useMemo(() => {
    if (!m) return {};
    return {
      ...baseChart,
      grid: { left: 4, right: 12, top: 16, bottom: 28, containLabel: true },
      tooltip: { ...baseChart.tooltip, trigger: "axis", formatter: (p: any[]) => `K = ${p[0].name}<br/>Silhouette: <b>${fmt(p[0].value, 3)}</b>` },
      xAxis: { type: "category", data: m.elbow.map((e) => e.k), name: "Jumlah cluster (K)", nameLocation: "middle", nameGap: 26, ...axisStyle },
      yAxis: { type: "value", ...axisStyle, min: 0 },
      series: [
        {
          type: "bar",
          data: m.elbow.map((e) => ({ value: e.silhouette, itemStyle: { color: e.k === m.k ? C.amber : "#C7D3E0" } })),
          barWidth: 16,
          itemStyle: { borderRadius: [3, 3, 0, 0] },
        },
      ],
    };
  }, [m]);

  const pcaOption = useMemo(() => {
    if (!m || !pca.data) return {};
    return {
      ...baseChart,
      grid: { left: 4, right: 12, top: 12, bottom: 28, containLabel: true },
      tooltip: { ...baseChart.tooltip, trigger: "item", formatter: (p: any) => `${p.data[2]}<br/><span style="color:${C.ink3}">${p.data[3]}</span><br/>Zona ${m.clusters[p.seriesIndex]!.nama}` },
      xAxis: { type: "value", name: `PC1 (${fmt(m.pca_var[0]! * 100, 0)}% variansi)`, nameLocation: "middle", nameGap: 24, ...axisStyle },
      yAxis: { type: "value", name: `PC2 (${fmt(m.pca_var[1]! * 100, 0)}%)`, nameLocation: "middle", nameGap: 30, ...axisStyle },
      series: m.clusters.map((c) => ({
        name: c.nama,
        type: "scatter",
        symbolSize: 5,
        large: true,
        itemStyle: { color: CLUSTER_COLORS[c.id], opacity: 0.6 },
        emphasis: { itemStyle: { opacity: 1, borderColor: "#fff", borderWidth: 1 } },
        data: pca.data.filter((p) => p.cluster === c.id).map((p) => [p.pc1, p.pc2, p.kecamatan, p.provinsi]),
      })),
    };
  }, [m, pca.data]);

  if (meta.error || model.error) return <ErrorBox error={meta.error ?? model.error} />;
  if (!m || !pre || !meta.data) return <Loading h={600} />;

  const loocv = m.idw.loocv[idwP]!;
  const totalRows = meta.data.meta.n_baris;
  const missingTotal = Object.values(pre.missing_sebelum).reduce((a, b) => a + b, 0);
  const koordinatDipulihkan = (pre.perbaikan_koordinat?.format ?? 0) + (pre.perbaikan_koordinat?.baru ?? 0);
  const titikLaut = pre.koordinat_laut ? pre.koordinat_laut.digeser_ke_pantai + pre.koordinat_laut.dipindah_ke_pusat_kabupaten : 0;

  const steps: { title: string; result: string; desc: string }[] = [
    { title: "Pemeriksaan duplikat", result: `${pre.duplikat} duplikat`, desc: "Memastikan tiap kecamatan hanya tercatat satu kali." },
    {
      title: "Penanganan nilai kosong",
      result: missingTotal ? `${missingTotal} nilai diimputasi` : "Tidak ada nilai kosong",
      desc: missingTotal ? "Nilai kosong diisi dengan median kolomnya." : "Semua kolom sudah terisi, tidak perlu imputasi.",
    },
    ...(pre.perbaikan_koordinat
      ? [{ title: "Perbaikan format angka koordinat", result: `${koordinatDipulihkan.toLocaleString("id-ID")} koordinat dipulihkan`, desc: "Memulihkan angka lintang dan bujur yang rusak format, misalnya koma yang hilang." }]
      : []),
    ...(pre.koordinat_laut
      ? [{ title: "Koreksi titik di laut", result: `${titikLaut.toLocaleString("id-ID")} titik dipindah ke darat`, desc: "Titik yang jatuh di laut digeser ke pantai terdekat atau ke pusat kabupatennya." }]
      : []),
    { title: "Validasi koordinat spasial", result: `${pre.koordinat_anomali} baris dibuang`, desc: "Membuang titik yang lokasinya jauh dari provinsi atau kabupaten tercatat." },
    { title: "Deteksi outlier (IQR)", result: "Dideteksi, dipertahankan", desc: "Outlier tetap dipakai karena valid secara geografis dan menjadi ciri zona iklim." },
    { title: "Seleksi fitur", result: `${m.features.length} fitur dipakai`, desc: "Memilih variabel cuaca yang relevan untuk clustering dan membuang kolom yang redundan." },
    { title: "Standardisasi", result: "StandardScaler", desc: "Menyamakan skala fitur menjadi z-score agar tidak ada fitur yang mendominasi." },
  ];

  return (
    <div className="space-y-10">
      <div>
      <PageHeader
        title="Preprocessing & Modelling"
      />
      <div>
        <KpiStrip
          items={[
            { label: "Data awal", value: totalRows.toLocaleString("id-ID"), unit: "baris" },
            { label: "Dibuang", value: String(totalRows - pre.n_akhir), unit: "baris", hint: `${fmt(((totalRows - pre.n_akhir) / totalRows) * 100, 1)}% dari data awal`, accent: "amber" },
            { label: "Data akhir", value: pre.n_akhir.toLocaleString("id-ID"), unit: "baris" },
            { label: "Fitur model", value: String(m.features.length), unit: "variabel" },
            { label: "Jumlah zona", value: String(m.k), unit: "cluster", hint: `silhouette ${fmt(m.silhouette, 3)}` },
          ]}
        />
      </div>
      </div>

      <Section title="Data Preprocessing" desc="Tahapan pembersihan dan penyiapan data sebelum clustering, berurutan sesuai nomor.">
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} data-aos="fade-up" data-aos-delay={(i % 4) * 60} className="glass relative flex gap-3 rounded-2xl px-4 py-3.5">
              <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[12.5px] font-semibold text-white">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold leading-snug text-ink">{s.title}</h3>
                <p className="mt-1 inline-block rounded-full bg-brand-50  py-0.5 text-[11.5px] font-semibold text-brand-700">{s.result}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Modelling: K-Means Clustering"
        desc="K-Means mengelompokkan kecamatan berdasarkan jarak Euclidean pada lima fitur yang sudah distandardisasi. Nilai K dipilih dengan metode Elbow dan Silhouette."
      >
        <KpiStrip
          items={[
            { label: "Jumlah cluster", value: String(m.k), unit: "zona" },
            { label: "Silhouette score", value: fmt(m.silhouette, 3), hint: "-1 sampai 1, makin tinggi makin baik" },
            { label: "Davies-Bouldin", value: fmt(m.dbi, 3), hint: "makin rendah makin baik" },
            { label: "Variansi PCA 2D", value: fmt((m.pca_var[0]! + m.pca_var[1]!) * 100, 0), unit: "%", hint: "dijelaskan PC1 dan PC2" },
          ]}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <PanelHeader title="Metode Elbow" sub="Inertia (within-cluster sum of squares) untuk K = 2 sampai 10" />
            <Chart option={elbowOption} height={240} />
          </Panel>
          <Panel>
            <PanelHeader title="Silhouette score" sub="Kualitas pemisahan cluster untuk tiap nilai K" />
            <Chart option={silOption} height={240} />
          </Panel>
        </div>
        <Panel>
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <PanelHeader title="Mengapa K = 3" />
              <div className="space-y-2.5 text-[13.5px] leading-relaxed text-ink-2">
                <p>
                  Penurunan inertia terbesar terjadi dari K = 2 ke K = 3, lalu penurunannya terus mengecil. K = 2 memang memiliki silhouette
                  tertinggi, tetapi hanya memisahkan wilayah panas dan sejuk sehingga kurang informatif.
                </p>
                <p>
                  K = 3 memisahkan wilayah sejuk menjadi dua karakter berbeda, yaitu yang cerah dan yang berawan atau hujan. Pembagian ini relevan
                  untuk rekomendasi kebencanaan dan pertanian, dengan silhouette yang tetap wajar ({fmt(m.silhouette, 2)}).
                </p>
              </div>
            </div>
            {/* Tinggi tabel mengikuti teks di sebelahnya; sisanya digulir di dalam kartu */}
            <div className="h-[280px] lg:h-auto lg:min-h-[220px] lg:[contain:size] hide-scroll [&>div]:h-full [&>div]:overflow-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead_tr]:!bg-white/95 [&_thead_tr]:backdrop-blur">
            <Table
              dense
              head={["K", "Inertia", "Silhouette", "Davies-Bouldin", "Calinski-Harabasz"]}
              align={["l", "r", "r", "r", "r"]}
              rows={m.elbow.map((e) => [
                <span className={e.k === m.k ? "font-semibold text-amber-700" : ""}>
                  {e.k}
                  {e.k === m.k ? " (dipilih)" : ""}
                </span>,
                fmt(e.inertia, 0),
                fmt(e.silhouette, 3),
                fmt(e.dbi, 3),
                fmt(e.chi, 0),
              ])}
            />
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Proyeksi PCA hasil cluster" sub="Setiap titik adalah satu kecamatan" right={<ClusterLegend clusters={m.clusters} />} />
          {pca.data ? <Chart option={pcaOption} height={380} /> : <Loading h={380} />}
        </Panel>

        <Panel>
          <PanelHeader title="Karakteristik zona" sub="Rata-rata fitur dan komposisi cuaca aktual tiap cluster" />
          <div className="overflow-x-auto rounded-md border border-line-2 [&_td:first-child]:pl-3">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="bg-brand-600 text-left text-white">
                  <th className="w-[180px] py-2.5 pl-3 pr-3 text-[12px] font-medium text-sky-100/75">Fitur</th>
                  {m.clusters.map((c) => (
                    <th key={c.id} className="px-3 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <ClusterDot id={c.id} onDark />
                        {c.nama}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-line-2">
                  <td className="py-2 pr-3 text-ink-2">Jumlah kecamatan</td>
                  {m.clusters.map((c) => (
                    <td key={c.id} className="tabular px-3 py-2 text-right font-semibold">
                      {c.jumlah.toLocaleString("id-ID")}
                    </td>
                  ))}
                </tr>
                {m.features.map((f) => (
                  <tr key={f} className="border-b border-line-2">
                    <td className="py-2 pr-3 text-ink-2">{METRICS[f].label}</td>
                    {m.clusters.map((c) => (
                      <td key={c.id} className="tabular px-3 py-2 text-right">
                        {fmt(c.profil[f], METRICS[f].digits)} <span className="text-[11px] text-ink-3">{METRICS[f].unit}</span>
                      </td>
                    ))}
                  </tr>
                ))}
                {(["Clear", "Clouds", "Rain"] as const).map((k) => (
                  <tr key={k} className="border-b border-line-2 last:border-0">
                    <td className="py-2 pr-3 text-ink-2">Sedang {KATEGORI_LABEL[k]!.toLowerCase()}</td>
                    {m.clusters.map((c) => {
                      const total = Object.values(c.kategori_cuaca).reduce((a, b) => a + b, 0);
                      return (
                        <td key={c.id} className="tabular px-3 py-2 text-right">
                          {fmt(((c.kategori_cuaca[k] ?? 0) / total) * 100, 0)}%
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="mt-4 grid gap-4 border-t border-line-2 pt-3 md:grid-cols-3">
            {m.clusters.map((c) => (
              <div key={c.id}>
                <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                  <ClusterDot id={c.id} />
                  {c.nama}
                </dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-ink-2">{c.deskripsi}</dd>
              </div>
            ))}
          </dl>
        </Panel>

      </Section>

    
      <Section
        title="Interpolasi Spasial: Inverse Distance Weighting (IDW)"
        desc="IDW tidak memakai hasil cluster, melainkan memperkirakan nilai cuaca di lokasi tanpa data dari kecamatan-kecamatan terdekat. Hasilnya dipakai pada fitur Cek Lokasimu."
      >
        <Panel>
          <PanelHeader
            title="Evaluasi IDW"
            sub={`Leave-One-Out Cross Validation dengan ${m.idw.k} tetangga terdekat`}
            right={
              <Segmented
                size="sm"
                label="Pangkat IDW"
                value={idwP}
                onChange={setIdwP}
                options={Object.keys(m.idw.loocv).map((p) => ({ value: p, label: `p = ${p}` }))}
              />
            }
          />
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Table
              dense
              head={["Variabel", "RMSE", "MAE", "Simpangan baku data", "RMSE / std"]}
              align={["l", "r", "r", "r", "r"]}
              rows={m.features.map((f) => {
                const r = loocv[f]!;
                return [
                  METRICS[f].label,
                  `${fmt(r.rmse, 2)} ${METRICS[f].unit}`,
                  `${fmt(r.mae, 2)} ${METRICS[f].unit}`,
                  `${fmt(r.std, 2)} ${METRICS[f].unit}`,
                  <span className="font-semibold text-brand-700">{fmt((r.rmse / r.std) * 100, 0)}%</span>,
                ];
              })}
            />
            <div className="space-y-2.5 text-[13.5px] leading-relaxed text-ink-2">
              <p className="rounded-lg bg-brand-600 px-3 py-2.5 font-mono text-[12.5px] text-white">ẑ(x) = Σ wᵢ·zᵢ / Σ wᵢ, &nbsp; wᵢ = 1 / dᵢᵖ</p>
              <p>
                Setiap kecamatan diprediksi dari {m.idw.k} tetangga terdekatnya tanpa memakai nilainya sendiri. Galat suhu (RMSE{" "}
                {fmt(m.idw.loocv["2"]!.suhu_C!.rmse, 2)} °C) jauh lebih kecil dari variasi suhu antar kecamatan ({fmt(m.idw.loocv["2"]!.suhu_C!.std, 2)} °C),
                artinya cuaca memiliki autokorelasi spasial yang kuat dan IDW layak dipakai.
              </p>
              <p>
                Jarak rata-rata ke kecamatan terdekat {fmt(m.idw.nn_mean_km, 1)} km (median {fmt(m.idw.nn_median_km, 1)} km). Pangkat p = 2 dipakai
                sebagai nilai default.
              </p>
            </div>
          </div>
        </Panel>
      </Section>
    </div>
  );
}
