/* =====================================================
   ANALITIK STATUS — FINAL MERGED VERSION
===================================================== */

let chartStatus;
let chartSebaran;
let kalenderKerjasama;
let tooltipEl;
let currentStatusFilter = "all"; // all | Aktif | Tidak Aktif
let currentTahunFilter = "all"; // 🔥 BARU: State Filter Tahun

/* ===============================
   HELPER: AMBIL TAHUN DARI DATA
================================ */
function getTahun(d) {
  if (d.tahun) return String(d.tahun);
  if (d.tglMulai) return new Date(d.tglMulai).getFullYear().toString();
  if (d.tglBerakhir) return new Date(d.tglBerakhir).getFullYear().toString();
  return "Tidak Diketahui";
}

/* ===============================
   POPULATE DROPDOWN FILTER TAHUN
================================ */
function populateTahunFilter() {
  const select = document.getElementById("filterTahun");
  if (!select) return;
  
  const tahunSet = new Set();
  (window.KERJASAMA || []).forEach(d => {
    tahunSet.add(getTahun(d));
  });
  
  // Urutkan tahun descending (terbaru dulu), "Tidak Diketahui" di paling bawah
  const tahunList = Array.from(tahunSet).sort((a, b) => {
    if (a === "Tidak Diketahui") return 1;
    if (b === "Tidak Diketahui") return -1;
    return b - a; 
  });
  
  select.innerHTML = '<option value="all">Semua Tahun</option>';
  
  tahunList.forEach(tahun => {
    const option = document.createElement("option");
    option.value = tahun;
    option.textContent = tahun;
    select.appendChild(option);
  });
}

/* ===============================
   FILTER STATUS (GLOBAL)
================================ */
function setStatusFilter(status) {
  currentStatusFilter = status;

  // 🔁 render ulang chart sebaran
  renderChartSebaran();

  // 🔄 update tampilan tombol (optional tapi rapi)
  document.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.classList.remove("ring-2", "ring-offset-2");
  });

  const activeBtn = document.querySelector(`[data-status-filter="${status}"]`);
  if (activeBtn) {
    activeBtn.classList.add("ring-2", "ring-offset-2");
  }
}

/* ===============================
   KALENDER KERJASAMA (FINAL)
================================ */
function renderKalenderKerjasama() {
  const el = document.getElementById("kalenderKerjasama");
  if (!el) return;

  if (kalenderKerjasama) {
    kalenderKerjasama.destroy();
  }

  /* ===============================
   MAP DATA → EVENT (START + END)
================================ */
  const events = [];

  (window.KERJASAMA || [])
    .filter((d) => d.tglMulai && d.tglBerakhir)
    .forEach((d) => {
      const sisaBulan = hitungSisaBulan(d.tglBerakhir);

      let warnaAkhir = "#10b981"; // hijau
      if (sisaBulan <= 3)
        warnaAkhir = "#ef4444"; // merah
      else if (sisaBulan <= 6) warnaAkhir = "#f59e0b"; // kuning

      // 🔵 EVENT TANGGAL MULAI
      events.push({
        start: d.tglMulai,
        allDay: true,
        backgroundColor: "#2563eb", // 🔵 biru
        borderColor: "#2563eb",
        extendedProps: {
          ...d,
          tipe: "mulai",
          sisaBulan,
        },
      });

      // 🔴🟡🟢 EVENT TANGGAL BERAKHIR
      events.push({
        start: d.tglBerakhir,
        allDay: true,
        backgroundColor: warnaAkhir,
        borderColor: warnaAkhir,
        extendedProps: {
          ...d,
          tipe: "berakhir",
          sisaBulan,
        },
      });
    });

  /* ===============================
     HITUNG BADGE PER TANGGAL
  ================================ */
  const eventCountMap = {};
  events.forEach((e) => {
    const tgl =
      typeof e.start === "string"
        ? e.start
        : e.start.toISOString().slice(0, 10);

    eventCountMap[tgl] = (eventCountMap[tgl] || 0) + 1;
  });

  /* ===============================
     INIT FULLCALENDAR
  ================================ */
  kalenderKerjasama = new FullCalendar.Calendar(el, {
    initialView: "dayGridMonth",
    locale: "id",
    height: "auto",

    showNonCurrentDates: false, // ❌ sembunyikan tanggal luar bulan
    fixedWeekCount: false, // ❌ jangan paksa 6 baris minggu

    headerToolbar: {
      left: "prev,next today",
      center: "title",
      right: "dayGridMonth,timeGridWeek",
    },

    events,
    eventDisplay: "block",
    displayEventTime: false,

    /* ===============================
       TITIK + BADGE ANGKA
    ================================ */
    eventContent(arg) {
      const tgl = arg.event.startStr;
      const jumlah = eventCountMap[tgl] || 0;

      return {
        html: `
      <div class="fc-dot-wrapper">
        <div class="fc-dot"
             style="background:${arg.event.backgroundColor}">
        </div>
        ${jumlah > 1 ? `<span class="fc-dot-badge">${jumlah}</span>` : ""}
      </div>
    `,
      };
    },

    /* ===============================
       TOOLTIP HOVER
    ================================ */
    eventMouseEnter(info) {
      const d = info.event.extendedProps;

      tooltipEl = document.createElement("div");
      tooltipEl.className = "fc-tooltip";

      tooltipEl.innerHTML = `
       <div class="text-xs font-semibold mb-1 ${
         d.tipe === "mulai" ? "text-blue-600" : "text-red-600"
       }">
      ${d.tipe === "mulai" ? "Mulai Kerjasama" : "Akhir Kerjasama"}
    </div>
        <div class="font-semibold mb-1">🏢 ${d.mitra || "-"}</div>
        <div>📄 ${d.jenisDokumen || "-"}</div>
        <div>📅 ${new Date(d.tglMulai).toLocaleDateString("id-ID")}
          – ${new Date(d.tglBerakhir).toLocaleDateString("id-ID")}</div>
        <div class="mt-1 font-semibold">⏳ Sisa ${d.sisaBulan} bulan</div>
      `;

      document.body.appendChild(tooltipEl);

      const rect = info.el.getBoundingClientRect();
      tooltipEl.style.left = rect.left + window.scrollX + "px";
      tooltipEl.style.top =
        rect.top + window.scrollY - tooltipEl.offsetHeight - 8 + "px";
    },

    eventMouseLeave() {
      if (tooltipEl) {
        tooltipEl.remove();
        tooltipEl = null;
      }
    },
    // 🔥 WAJIB DI DALAM INI
    datesSet(info) {
      renderTabelStatusFromEvents(events, info.view.currentStart);
    },
  });

  kalenderKerjasama.render();
}

/* ===============================
   HITUNG SISA BULAN
================================ */
function hitungSisaBulan(tglBerakhir) {
  const end = new Date(tglBerakhir);
  const now = new Date();

  return (
    (end.getFullYear() - now.getFullYear()) * 12 +
    (end.getMonth() - now.getMonth())
  );
}

/* ===============================
   CHART DONUT (MoU / MoA / IA)
================================ */
function renderChartStatus() {
  const canvas = document.getElementById("chartStatusDokumen");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (chartStatus) chartStatus.destroy();

  const stat = hitungStatusPerJenis(window.KERJASAMA || []);

  const labels = ["MoU", "MoA", "IA"];
  const totals = labels.map((j) => stat[j].aktif + stat[j].tidakAktif);

  chartStatus = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data: totals,
          backgroundColor: ["#2563eb", "#f59e0b", "#10b981"],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "65%",
      layout: { padding: 10 },
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 12 },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              const jenis = ctx.label;
              const d = stat[jenis];
              return [`Aktif : ${d.aktif}`, `Tidak Aktif : ${d.tidakAktif}`];
            },
          },
        },
      },
      // ⚠️ JANGAN ADA onClick DI SINI
    },
  });
}

function renderDetailStatus(jenis, data) {
  const box = document.getElementById("chart-detail");
  if (!box) return;

  box.classList.remove("hidden");

  box.innerHTML = `
    <div style="font-weight:600; font-size:16px; margin-bottom:8px">
      ${jenis}
    </div>

    <table style="width:100%; font-size:14px">
      <tr>
        <td>Aktif</td>
        <td style="text-align:right; font-weight:600; color:green">
          ${data.aktif}
        </td>
      </tr>
      <tr>
        <td>Tidak Aktif</td>
        <td style="text-align:right; font-weight:600; color:red">
          ${data.tidakAktif}
        </td>
      </tr>
    </table>
  `;
}

function hitungChartStatusAktif(data = []) {
  const result = {
    aktif: 0,
    tidakAktif: 0,
  };

  data.forEach((d) => {
    const status = (d.status || "").toLowerCase();

    if (status === "tidak aktif") {
      result.tidakAktif++;
    } else if (status) {
      result.aktif++;
    }
  });

  return result;
}
function hitungStatusPerJenis(data = []) {
  const result = {
    MoU: { aktif: 0, tidakAktif: 0 },
    MoA: { aktif: 0, tidakAktif: 0 },
    IA: { aktif: 0, tidakAktif: 0 },
  };

  data.forEach((d) => {
    const jenis = (d.jenisDokumen || "").toUpperCase();
    const status = (d.status || "").toLowerCase();

    let key = null;
    if (jenis.includes("MOU")) key = "MoU";
    else if (jenis.includes("MOA")) key = "MoA";
    else if (jenis.includes("IA")) key = "IA";

    if (!key) return;

    if (status === "tidak aktif") {
      result[key].tidakAktif++;
    } else {
      result[key].aktif++;
    }
  });

  return result;
}

/* ===============================
   BAR SEBARAN DOKUMEN
================================ */
function getStatusDokumen(d) {
  const ket = (d.keterangan || "").toLowerCase();

  if (ket.includes("tidak aktif")) return "Tidak Aktif";
  if (ket.includes("berakhir")) return "Tidak Aktif";
  if (ket.includes("aktif")) return "Aktif";

  return "Tidak Aktif";
}

/* ===============================
   FILTER GABUNGAN (STATUS & TAHUN)
================================ */
function setTahunFilter(tahun) {
  currentTahunFilter = tahun;
  renderChartSebaran();
  hideDetailSebaran(); // Sembunyikan detail saat filter berubah agar tidak misleading
}

function setStatusFilter(status) {
  currentStatusFilter = status;
  renderChartSebaran();
  hideDetailSebaran(); // Sembunyikan detail saat filter berubah

  document.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.classList.remove("ring-2", "ring-offset-2");
  });

  const activeBtn = document.querySelector(`[data-status-filter="${status}"]`);
  if (activeBtn) {
    activeBtn.classList.add("ring-2", "ring-offset-2");
  }
}

function getFilteredAnalitik() {
  return (window.KERJASAMA || []).filter((d) => {
    const matchStatus = currentStatusFilter === "all" || getStatusDokumen(d) === currentStatusFilter;
    const matchTahun = currentTahunFilter === "all" || getTahun(d) === currentTahunFilter;
    return matchStatus && matchTahun;
  });
}

function hitungSebaranDokumen(data = []) {
  const jenisList = ["MoU", "MoA", "IA"];
  const tingkatSet = new Set();

  // kumpulkan semua tingkat yang ada
  data.forEach((d) => {
    if (d.tingkat) tingkatSet.add(d.tingkat);
  });

  const tingkatList = Array.from(tingkatSet);

  // init struktur
  const result = {};
  jenisList.forEach((j) => {
    result[j] = {};
    tingkatList.forEach((t) => (result[j][t] = 0));
  });

  // hitung
  data.forEach((d) => {
    const jenis = (d.jenisDokumen || "").toUpperCase();
    const tingkat = d.tingkat;

    let key = null;
    if (jenis.includes("MOU")) key = "MoU";
    else if (jenis.includes("MOA")) key = "MoA";
    else if (jenis.includes("IA")) key = "IA";

    if (key && tingkat) {
      result[key][tingkat]++;
    }
  });

  return { jenisList, tingkatList, data: result };
}

/* ===============================
   BAR SEBARAN DOKUMEN
================================ */
function renderChartSebaran() {
  console.log("🔥 RENDER CHART SEBARAN DIPANGGIL");
  console.log("FILTER STATUS:", currentStatusFilter, "| FILTER TAHUN:", currentTahunFilter);
  
  const canvas = document.getElementById("chartSebaranDokumen");
  if (!canvas) {
    console.error("❌ Canvas chartSebaranDokumen tidak ditemukan!");
    return;
  }

  const ctx = canvas.getContext("2d");
  if (chartSebaran) chartSebaran.destroy();

  const filteredData = getFilteredAnalitik(); // 🔥 GUNAKAN FUNGSI FILTER BARU
  const hasil = hitungSebaranDokumen(filteredData);

  const { jenisList, tingkatList, data } = hasil;
  
  console.log("📊 Data untuk chart:", { jenisList, tingkatList });

  const colors = ["#2563eb", "#22c55e", "#f59e0b", "#ef4444"];

  const datasets = tingkatList.map((tingkat, i) => ({
    label: tingkat,
    data: jenisList.map((j) => data[j][tingkat]),
    backgroundColor: colors[i % colors.length],
  }));

  chartSebaran = new Chart(ctx, {
    type: "bar",
    data: {
      labels: jenisList,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      layout: { padding: 10 },
      scales: {
        x: { stacked: true, beginAtZero: true, ticks: { stepSize: 50 } },
        y: { stacked: true },
      },
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 12 } },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              if (context.parsed.x !== null) label += context.parsed.x + ' dokumen';
              return label;
            }
          }
        },
        datalabels: {
          anchor: 'center', align: 'center', color: '#ffffff',
          font: { weight: 'bold', size: 12 },
          formatter: (value) => value > 0 ? value : '',
        },
      },
      
      //  EVENT ON CLICK DENGAN DEBUGGING
      onClick: (event, elements) => {
        console.log("🖱️ CHART DIKLIK!");
        console.log("Elements:", elements);
        
        if (elements.length > 0) {
          const firstPoint = elements[0];
          const datasetIndex = firstPoint.datasetIndex;
          const index = firstPoint.index;

          const clickedTingkat = tingkatList[datasetIndex];
          const clickedJenis = jenisList[index];

          console.log("✅ Klik pada:", clickedJenis, clickedTingkat);
          
          // Panggil fungsi showDetailSebaran
          if (typeof showDetailSebaran === 'function') {
            showDetailSebaran(clickedJenis, clickedTingkat);
          } else {
            console.error("❌ Fungsi showDetailSebaran tidak ditemukan!");
          }
        } else {
          console.log("🔽 Klik di area kosong, sembunyikan tabel");
          if (typeof hideDetailSebaran === 'function') {
            hideDetailSebaran();
          }
        }
      }
    },
    plugins: [ChartDataLabels],
  });
  
  console.log("✅ Chart Sebaran berhasil dibuat");
}
/* ===============================
   RENDER TABEL STATUS (RINGAN)
================================ */
function renderTabelStatusFromEvents(events, currentDate) {
  const tb = document.getElementById("statusKerjasamaBody");
  if (!tb) return;

  tb.innerHTML = "";

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  // 🔎 filter hanya event di bulan aktif
  const filtered = events.filter((e) => {
    const date = new Date(e.start);
    return (
      date.getMonth() === currentMonth && date.getFullYear() === currentYear
    );
  });

  if (filtered.length === 0) {
    tb.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-6 text-gray-400">
          Tidak ada kerjasama bulan ini
        </td>
      </tr>
    `;
    return;
  }

  filtered.forEach((e, i) => {
    const d = e.extendedProps;

    // 🎨 Tentukan status dari warna
    let status = "Aktif";
    let badgeClass = "bg-green-100 text-green-700";

    if (e.backgroundColor === "#ef4444") {
      status = "Berakhir (≤3 bulan)";
      badgeClass = "bg-red-100 text-red-700";
    } else if (e.backgroundColor === "#f59e0b") {
      status = "Segera Berakhir (≤6 bulan)";
      badgeClass = "bg-yellow-100 text-yellow-700";
    } else if (e.backgroundColor === "#2563eb") {
      status = "Mulai Kerjasama";
      badgeClass = "bg-blue-100 text-blue-700";
    }

    tb.innerHTML += `
  <tr>
    <td class="border px-3 py-2 text-center">${i + 1}</td>
    <td class="border px-3 py-2">${d.mitra || "-"}</td>
    <td class="border px-3 py-2 text-center">${d.jenisDokumen || "-"}</td>
    <td class="border px-3 py-2 text-center">
      ${new Date(d.tglMulai).toLocaleDateString("id-ID")}
      -
      ${new Date(d.tglBerakhir).toLocaleDateString("id-ID")}
    </td>
    <td class="border px-3 py-2 text-center">
      <span class="px-2 py-1 rounded text-xs ${badgeClass}">
        ${status}
      </span>
    </td>
  </tr>
`;
  });
}

/* ===============================
   FUNGSI DOWNLOAD CHART SEBARAN
================================ */
function downloadChartSebaran() {
  const canvas = document.getElementById("chartSebaranDokumen");
  const btn = document.getElementById("btnDownloadSebaran");
  
  if (!canvas || !btn) return;

  // Disable tombol sementara
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="hidden sm:inline">Memproses...</span>`;

  try {
    const imageURL = canvas.toDataURL("image/png");
    
    const statusLabel = currentStatusFilter === "all" ? "SemuaStatus" : currentStatusFilter.replace(/\s+/g, "_");
    const tahunLabel = currentTahunFilter === "all" ? "SemuaTahun" : currentTahunFilter; // 🔥 Label tahun
    const timestamp = new Date().toISOString().slice(0, 10);
    
    const filename = `Sebaran_Dokumen_${statusLabel}_${tahunLabel}_${timestamp}`; // 🔥 Nama file diperbarui
    
    const link = document.createElement("a");
    link.href = imageURL;
    link.download = `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showDownloadToast("✅ Bagan berhasil diunduh!");
    
  } catch (error) {
    console.error("Gagal download chart:", error);
    showDownloadToast("❌ Gagal mengunduh bagan", true);
  } finally {
    // Restore tombol
    setTimeout(() => {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }, 800);
  }
}

/* ===============================
   TOAST NOTIFICATION (OPSIONAL)
================================ */
function showDownloadToast(message, isError = false) {
  // Hapus toast lama jika ada
  const oldToast = document.getElementById("download-toast");
  if (oldToast) oldToast.remove();
  
  // Buat toast baru
  const toast = document.createElement("div");
  toast.id = "download-toast";
  toast.className = `fixed bottom-4 right-4 px-4 py-2.5 rounded-lg shadow-lg z-50 text-sm font-medium
                     ${isError ? "bg-red-500 text-white" : "bg-gray-800 text-white"}
                     animate-[slideIn_0.3s_ease-out]`;
  toast.innerHTML = `
    <div class="flex items-center gap-2">
      <span>${isError ? "⚠️" : "✅"}</span>
      <span>${message}</span>
    </div>
  `;
  
  document.body.appendChild(toast);
  
  // Auto hide setelah 3 detik
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ===============================
   INIT EVENT LISTENER DOWNLOAD
================================ */
function initDownloadSebaran() {
  const btn = document.getElementById("btnDownloadSebaran");
  if (!btn) return;
  
  btn.addEventListener("click", downloadChartSebaran);
}
/* ===============================
   TABEL DETAIL SEBARAN (INTERAKTIF)
================================ */
/* ===============================
   TABEL DETAIL SEBARAN (INTERAKTIF)
================================ */
function showDetailSebaran(jenis, tingkat) {
  const container = document.getElementById("detailSebaranContainer");
  const tbody = document.getElementById("detailSebaranBody");
  const title = document.getElementById("detailSebaranTitle");

  if (!container || !tbody) return;

  const statusText = currentStatusFilter === "all" ? "Semua Status" : currentStatusFilter;
  const tahunText = currentTahunFilter === "all" ? "Semua Tahun" : currentTahunFilter;
  
  // 🔥 Update judul untuk menampilkan filter tahun yang aktif
  title.innerHTML = `📋 Detail: <span class="font-bold text-gray-800">${jenis}</span> - <span class="font-bold text-gray-800">${tingkat}</span> <span class="text-gray-500 text-xs font-normal">(${statusText}, ${tahunText})</span>`;

  const filteredData = (window.KERJASAMA || []).filter(d => {
    const docJenis = (d.jenisDokumen || "").toUpperCase();
    const docTingkat = d.tingkat;
    const docStatus = getStatusDokumen(d);
    const docTahun = getTahun(d); // 🔥 Ambil tahun dokumen

    const matchJenis = docJenis.includes(jenis.toUpperCase());
    const matchTingkat = docTingkat === tingkat;
    const matchStatus = currentStatusFilter === "all" || docStatus === currentStatusFilter;
    const matchTahun = currentTahunFilter === "all" || docTahun === currentTahunFilter; // 🔥 Cek kecocokan tahun

    return matchJenis && matchTingkat && matchStatus && matchTahun;
  });

  console.log(`📊 Ditemukan ${filteredData.length} data`);

  // Render isi tabel
  tbody.innerHTML = "";
  if (filteredData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-6 text-gray-500 italic">
          Tidak ada data kerjasama yang sesuai dengan filter ini.
        </td>
      </tr>`;
  } else {
    filteredData.forEach((d, i) => {
      const status = getStatusDokumen(d);
      const badgeClass = status === "Aktif" 
        ? "bg-green-100 text-green-700 border border-green-200" 
        : "bg-red-100 text-red-700 border border-red-200";

      tbody.innerHTML += `
        <tr class="hover:bg-blue-50/50 transition-colors">
          <td class="border-r px-3 py-2.5 text-gray-500">${i + 1}</td>
          <td class="border-r px-3 py-2.5 font-medium text-gray-800">${d.mitra || "Tanpa Nama"}</td>
          <td class="border-r px-3 py-2.5 text-gray-600">${d.jenisDokumen || "-"}</td>
          <td class="border-r px-3 py-2.5 text-gray-600">${d.tingkat || "-"}</td>
          <td class="px-3 py-2.5 text-center">
            <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${badgeClass}">
              ${status}
            </span>
          </td>
        </tr>
      `;
    });
  }

  // Tampilkan container
  console.log("✅ Menampilkan tabel detail");
  container.classList.remove("hidden");
  
  setTimeout(() => {
    container.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, 100);
}

function hideDetailSebaran() {
  console.log("🔽 hideDetailSebaran dipanggil");
  const container = document.getElementById("detailSebaranContainer");
  if (container) {
    container.classList.add("hidden");
  }
}

function hideDetailSebaran() {
  const container = document.getElementById("detailSebaranContainer");
  if (container) {
    container.classList.add("hidden");
  }
}
/* ===============================
   ENTRY POINT ANALITIK STATUS
================================ */
function initAnalitikStatus() {
  currentStatusFilter = "all";
  currentTahunFilter = "all"; // 🔥 Reset filter tahun

  document.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.classList.remove("ring-2", "ring-offset-2");
  });

  const defaultBtn = document.querySelector('[data-status-filter="all"]');
  if (defaultBtn) defaultBtn.classList.add("ring-2", "ring-offset-2");
  
  const defaultTahun = document.getElementById("filterTahun");
  if (defaultTahun) defaultTahun.value = "all"; // 🔥 Reset dropdown tahun

  if (!Array.isArray(window.KERJASAMA) || window.KERJASAMA.length === 0) {
    loadKerjasamaFromSheet().then(() => {
      populateTahunFilter(); // 🔥 Isi dropdown tahun setelah data siap
      renderAllAnalitikStatus();
      initDownloadSebaran();
    });
  } else {
    populateTahunFilter(); // 🔥 Isi dropdown tahun
    renderAllAnalitikStatus();
    initDownloadSebaran();
  }
}
/* ===============================
   RENDER SEMUA KOMPONEN
================================ */
function renderAllAnalitikStatus() {
  renderKalenderKerjasama();
  renderChartStatus();
  renderChartSebaran();
}
