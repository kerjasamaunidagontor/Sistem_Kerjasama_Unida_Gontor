/* ===============================
   DATA KEGIATAN (MOCK)
=============================== */
let KEGIATAN = [];

/* ===============================
   CONFIG
=============================== */
let KEGIATAN_PAGE = 1;
const KEGIATAN_PER_PAGE = 50;

/* ===============================
   FILTER + SEARCH
=============================== */
function applyKegiatanFilter() {
  setTimeout(() => {
    KEGIATAN_PAGE = 1;
    renderKegiatanTable();
  }, 10); // Delay 10ms untuk pastikan DOM update
}

function getFilteredKegiatan() {
  // 🔍 Global search (existing)
  const globalKeyword = document.getElementById("search-kegiatan")?.value.toLowerCase() || "";
  const bidangDropdown = document.getElementById("filter-kegiatan")?.value || "";

  // 🔍 Filter per kolom (dropdown & date range)
  const filterUnit = document.getElementById("filter-unit")?.value.toLowerCase() || "";
  const filterJenis = document.getElementById("filter-jenis")?.value.toLowerCase() || "";
  const filterBentuk = document.getElementById("filter-bentuk")?.value.toLowerCase() || "";
  const filterTingkat = document.getElementById("filter-tingkat")?.value.toLowerCase() || "";
  const filterTanggalFrom = document.getElementById("filter-tanggal-from")?.value || "";
  const filterTanggalTo = document.getElementById("filter-tanggal-to")?.value || "";
  const searchJudul = document.getElementById("search-judul")?.value.toLowerCase() || "";
  const filterMitra = document.getElementById("filter-mitra")?.value.toLowerCase() || "";
  const filterKeterangan = document.getElementById("filter-keterangan")?.value.toLowerCase() || "";

  return KEGIATAN.filter((k) => {
    // Filter bidang dari dropdown utama
    const matchBidang = !bidangDropdown || (k.bidang ?? "").toLowerCase() === bidangDropdown;

    // Filter global search
    const matchGlobal = !globalKeyword || Object.values(k).some((v) =>
      String(v ?? "").toLowerCase().includes(globalKeyword)
    );

    // 🔍 Filter per kolom
    const matchUnit = !filterUnit || (k.pj ?? "").toLowerCase().includes(filterUnit);
    const matchJenis = !filterJenis || (k.bidang ?? "").toLowerCase() === filterJenis;
    const matchBentuk = !filterBentuk || (k.bentuk ?? "").toLowerCase() === filterBentuk;
    const matchTingkat = !filterTingkat || (k.tingkat ?? "").toLowerCase() === filterTingkat;
    
    // 📅 Filter Date Range
    const tanggalKegiatan = k.tanggal ? new Date(k.tanggal) : null;
    const dateFrom = filterTanggalFrom ? new Date(filterTanggalFrom) : null;
    const dateTo = filterTanggalTo ? new Date(filterTanggalTo + 'T23:59:59') : null; // include whole day
    
    const matchTanggal = (!dateFrom || (tanggalKegiatan && tanggalKegiatan >= dateFrom)) &&
                         (!dateTo || (tanggalKegiatan && tanggalKegiatan <= dateTo));
    
    const matchJudul = !searchJudul || (k.deskripsi ?? "").toLowerCase().includes(searchJudul);
    const matchMitra = !filterMitra || (k.mitra ?? "").toLowerCase().includes(filterMitra);
    const matchKeterangan = !filterKeterangan || (k.status ?? "").toLowerCase() === filterKeterangan;

    return matchBidang && matchGlobal && 
           matchUnit && matchJenis && matchBentuk && matchTingkat && 
           matchTanggal && matchJudul && matchMitra && matchKeterangan;
  });
}
function resetAllFilters() {
  // Reset semua dropdown
  ['unit', 'jenis', 'bentuk', 'tingkat', 'keterangan'].forEach(id => {
    const el = document.getElementById(`filter-${id}`);
    if (el) el.value = '';
  });
  
  // Reset date range
  document.getElementById('filter-tanggal-from').value = '';
  document.getElementById('filter-tanggal-to').value = '';
  
  // Reset text search
  ['judul', 'mitra'].forEach(id => {
    const el = document.getElementById(`search-${id}`);
    if (el) el.value = '';
  });
  
  // Reset global search & filter
  const globalSearch = document.getElementById('search-kegiatan');
  const filterKegiatan = document.getElementById('filter-kegiatan');
  if (globalSearch) globalSearch.value = '';
  if (filterKegiatan) filterKegiatan.value = '';
  
  // Re-apply filter
  applyKegiatanFilter();
}
/* ===============================
   POPULATE DROPDOWN FILTER DARI DATA
=============================== */
function populateColumnFilters() {
  // 🔹 Ambil data unik untuk setiap kolom
  const units = [...new Set(KEGIATAN.map(k => k.pj).filter(Boolean))].sort();
  const bentuk = [...new Set(KEGIATAN.map(k => k.bentuk).filter(Boolean))].sort();
  const mitra = [...new Set(KEGIATAN.map(k => k.mitra).filter(Boolean))].sort();

  // 🔹 Helper: isi select
  const fillSelect = (id, items, placeholder = "Pilih...") => {
    const select = document.getElementById(id);
    if (!select) return;
    
    const currentValue = select.value; // preserve selected
    select.innerHTML = `<option value="">${placeholder}</option>`;
    
    items.forEach(item => {
      const opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      if (item.toLowerCase() === currentValue.toLowerCase()) {
        opt.selected = true;
      }
      select.appendChild(opt);
    });
  };

  // 🔹 Isi dropdown
  fillSelect("filter-unit", units, "Semua Unit");
  fillSelect("filter-bentuk", bentuk, "Semua Bentuk");
  fillSelect("filter-mitra", mitra, "Semua Mitra");
}
/* ===============================
   DOWNLOAD FILE (ADVANCED) - UPDATED v3 (Dengan Link SIMKERMA)
=============================== */

// 🔥 CSV DOWNLOAD - DENGAN LINK SIMKERMA
function downloadKegiatanCSV() {
  const data = getFilteredKegiatan();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  const headers = [
    "Unit",
    "Jenis",
    "Bentuk",
    "Tingkat",
    "Tanggal",
    "Judul",
    "Mitra",
    "Jenis Mitra",
    "Status",
    "Laporan",
    "Dokumen",
    "Link SIMKERMA", // 🔥 BARU
  ];

  const rows = data.map((d) => [
    d.pj,
    d.bidang,
    d.bentuk,
    d.tingkat,
    d.tanggal,
    d.deskripsi,
    d.mitra,
    d.jenisMitra || "",
    d.status,
    d.laporan || "",
    d.dokumen || "",
    d.linkSimkerma || "", // 🔥 BARU
  ]);

  let csvContent =
    headers.join(",") + "\n" + rows.map((r) => r.join(",")).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "data-kegiatan.csv";
  a.click();
}

// 🔥 EXCEL DOWNLOAD - DENGAN LINK SIMKERMA
function downloadKegiatanExcel() {
  const data = getFilteredKegiatan();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  const formatted = data.map((d) => ({
    Unit: d.pj,
    Jenis: d.bidang,
    "Bentuk Kegiatan": d.bentuk,
    Tingkat: d.tingkat,
    Tanggal: d.tanggal,
    Judul: d.deskripsi,
    Mitra: d.mitra,
    "Jenis Mitra": d.jenisMitra || "",
    Status: d.status,
    Laporan: d.laporan || "",
    Dokumen: d.dokumen || "",
    "Link SIMKERMA": d.linkSimkerma || "", // 🔥 BARU
  }));

  const worksheet = XLSX.utils.json_to_sheet(formatted);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Kegiatan");

  XLSX.writeFile(workbook, "data-kegiatan.xlsx");
}

// 🔥 PDF DOWNLOAD - DENGAN LINK SIMKERMA
async function downloadKegiatanPDF() {
  const data = getFilteredKegiatan();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("l", "mm", "a4"); // landscape biar muat 12 kolom

  const tableData = data.map((d) => [
    d.pj,
    d.bidang,
    d.bentuk,
    d.tingkat,
    d.tanggal,
    d.deskripsi,
    d.mitra,
    d.jenisMitra || "",
    d.status,
    d.laporan || "",
    d.dokumen || "",
    d.linkSimkerma || "", // 🔥 BARU
  ]);

  doc.text("Data Kegiatan Kerjasama", 14, 10);

  doc.autoTable({
    head: [
      [
        "Unit",
        "Jenis",
        "Bentuk",
        "Tingkat",
        "Tanggal",
        "Judul",
        "Mitra",
        "Jenis Mitra",
        "Status",
        "Laporan",
        "Dokumen",
        "Link SIMKERMA", // 🔥 BARU
      ],
    ],
    body: tableData,
    startY: 20,
    styles: { 
      fontSize: 4.5,              // 🔥 diperkecil sedikit agar muat 12 kolom di A4 Landscape
      cellWidth: "wrap",
      overflow: "linebreak",
      halign: "left",
    },
    columnStyles: {
      5: { cellWidth: 35 },  // Judul (teks panjang)
      7: { cellWidth: 25 },  // Jenis Mitra
      9: { cellWidth: 25 },  // Laporan
      10: { cellWidth: 25 }, // Dokumen
      11: { cellWidth: 40 }, // Link SIMKERMA (URL bisa panjang)
    },
  });

  doc.save("data-kegiatan.pdf");
}

/* ===============================
   RENDER TABLE
=============================== */
function renderKegiatanTable() {
  const tbody = document.getElementById("kegiatan-body");
  if (!tbody) return;

  tbody.innerHTML = "";

  const data = getFilteredKegiatan();
  const start = (KEGIATAN_PAGE - 1) * KEGIATAN_PER_PAGE;
  const pageData = data.slice(start, start + KEGIATAN_PER_PAGE);

  if (!pageData.length) {
    tbody.innerHTML = `
    <tr>
      <td colspan="9" class="p-4 text-center text-gray-500">
        Data tidak ditemukan
      </td>
    </tr>`;
    return;
  }

  pageData.forEach((k, i) => {
    tbody.innerHTML += `
      <tr class="border-b hover:bg-gray-50">
        <td class="p-3">${k.pj}</td>
        <td class="p-3">${k.bidang}</td>
        <td class="p-3">${k.bentuk}</td>
        <td class="p-3">${k.tingkat}</td>
        <td class="p-3">${formatTanggalMMDDYYYY(k.tanggal)}</td>
        <td class="p-3">${k.deskripsi}</td>
        <td class="p-3">${k.mitra}</td>
        <td class="p-3">
  ${renderStatusBadge(k.status)}
</td>

        <td
  class="p-2 text-center w-20 whitespace-nowrap
         sticky right-0 bg-white z-10"
>
  <div class="flex justify-center gap-2">
  <button
    onclick="openKegiatanDetail(${k.row})"
    title="Detail"
    class="w-8 h-8 flex items-center justify-center rounded-lg
           bg-green-100 text-green-600
           hover:bg-green-200 transition"
  >
    🔍
  </button>

  <button
    onclick="deleteKegiatan(${k.row})"
    title="Hapus"
    class="w-8 h-8 flex items-center justify-center rounded-lg
           bg-red-100 text-red-600
           hover:bg-red-200 transition"
  >
    🗑️
  </button>
</div>

</td>

      </tr>
    `;
  });

  renderKegiatanPagination(data.length);
}

async function openKegiatanForm() {
  bindKegiatanForm();
  
  // 🔥 Tambahkan await untuk fungsi async
  await populateBentukKegiatanSelect();
  if (typeof loadJenisMitra === "function") {
    await loadJenisMitra();
  }

  populateJenisMitraSelect();
  renderPendanaanDropdown();
  renderFakultasDropdown();
  renderProdiDropdown();

  if (!window.KERJASAMA || window.KERJASAMA.length === 0) {
    if (typeof loadKerjasamaFromSheet === "function") {
      await loadKerjasamaFromSheet();
    }
  }

  kegiatanPopulateMitraDropdown();

  const modal = document.getElementById("kegiatan-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeKegiatanForm() {
  const modal = document.getElementById("kegiatan-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");

  document.getElementById("kegiatanIndex").value = "";
  modal
    .querySelectorAll("input, textarea, select")
    .forEach((el) => (el.value = ""));
}
/* ===============================
   DETAIL KEGIATAN (FULL)
=============================== */
let DETAIL_INDEX = null;

function openKegiatanDetail(sheetRow) {
  console.log("Detail row:", sheetRow);
  console.log("KEGIATAN:", KEGIATAN);

  // ===============================
  // GUARD: kalau dipanggil dari dashboard
  // dan modal belum ada di DOM
  // ===============================
  let modal = document.getElementById("kegiatan-detail-modal");
  let content = document.getElementById("kegiatan-detail-content");

  if (!modal || !content) {
    showLoading("Membuka detail kegiatan...");

    loadPage("kegiatan").then(() => {
      setTimeout(() => {
        openKegiatanDetail(sheetRow);
      }, 100);
    });

    return;
  }

  // ===============================
  // LOGIC LAMA (TIDAK DIUBAH)
  // ===============================
  showLoading("Memuat detail kegiatan...");

  setTimeout(() => {
    const k = KEGIATAN.find((x) => Number(x.row) === Number(sheetRow));

    if (!k) {
      hideLoading();
      alert("Data kegiatan tidak ditemukan");
      return;
    }

    DETAIL_INDEX = sheetRow;

    content.innerHTML = `
      <div><b>Mitra</b><br>${k.no || "-"}</div>
      <div><b>Mitra Terkait</b><br>${k.mitra || "-"}</div>

      <div><b>Tanggal</b><br>${formatTanggal(k.tanggal || "-")}</div>
      <div><b>Tingkat</b><br>${k.tingkat || "-"}</div>

      <div><b>Jenis Mitra</b><br>${k.jenisMitra || "-"}</div>
      <div><b>Jenis Dokumen</b><br>${k.jenisDokumen || "-"}</div>

      <div><b>Bentuk Kegiatan</b><br>${k.bentuk || "-"}</div>
      <div><b>Bidang</b><br>${k.bidang || "-"}</div>

      <div><b>Pendanaan</b><br>${k.pendanaan || "-"}</div>
      <div><b>Fakultas / Satker</b><br>${k.fakultas || "-"}</div>

      <div><b>Penanggung Jawab</b><br>${k.pj || "-"}</div>
      <div><b>Tahun</b><br>${k.tahun || "-"}</div>

      <div>
        <b>Status</b><br>
        ${
          isAdmin()
            ? `<select id="detail-status" class="input">
                 <option value="">Status</option>
                 <option ${k.status === "Diterima" ? "selected" : ""}>Diterima</option>
                 <option ${k.status === "Direvisi" ? "selected" : ""}>Direvisi</option>
                 <option ${k.status === "Belum Sesuai" ? "selected" : ""}>Belum Sesuai</option>
                 <option ${k.status === "Belum Laporan" ? "selected" : ""}>Belum Laporan</option>
                 <option ${k.status === "Proses" ? "selected" : ""}>Proses</option>
               </select>`
            : k.status || "-"
        }
      </div>

      <div><b>SIMKERMA</b><br>${k.simkerma || "-"}</div>
      <div><b>Cek Laporan</b><br>${k.cekLaporan || "-"}</div>

      <div class="md:col-span-2">
        <b>Link SIMKERMA</b><br>
        ${
          isAdmin()
            ? `<input
                  id="detail-link-simkerma"
                  type="text"
                  value="${k.linkSimkerma || ""}"
                  class="w-full border rounded px-2 py-1"
               />`
            : k.linkSimkerma
              ? `<a href="${k.linkSimkerma}" target="_blank" class="text-blue-600 underline">Buka Link</a>`
              : "-"
        }
      </div>

      <div class="md:col-span-2">
        <b>Laporan Kegiatan</b><br>
        ${
          k.laporan
            ? `<a href="${k.laporan}" target="_blank" class="text-blue-600 underline">Buka Laporan</a>`
            : "-"
        }
      </div>

      <div class="md:col-span-2">
        <b>Dokumen Kegiatan</b><br>
        ${
          k.dokumen
            ? `<a href="${k.dokumen}" target="_blank" class="text-blue-600 underline">Buka Dokumen</a>`
            : "-"
        }
      </div>

      <div class="md:col-span-2">
        <b>Deskripsi</b><br>${k.deskripsi || "-"}
      </div>

      <div class="md:col-span-2">
        <b>Catatan</b><br>
        ${
          isAdmin()
            ? `<textarea
                  id="detail-catatan"
                  class="w-full border rounded px-2 py-1"
                  rows="3"
               >${k.catatan || ""}</textarea>`
            : k.catatan || "-"
        }
      </div>

      ${
        isAdmin()
          ? `<div class="md:col-span-2 text-right mt-4">
               <button
                 onclick="saveDetailAdmin()"
                 class="bg-purple-600 text-white px-4 py-2 rounded"
               >
                 Simpan Perubahan
               </button>
             </div>`
          : ""
      }
    `;

    modal.classList.remove("hidden");
    modal.classList.add("flex");

    hideLoading();
  }, 150);
}

function closeKegiatanDetail() {
  const modal = document.getElementById("kegiatan-detail-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}
function editFromDetail() {
  showLoading("Membuka form edit...");

  const k = KEGIATAN.find((x) => Number(x.row) === Number(DETAIL_INDEX));
  if (!k) {
    hideLoading();
    return alert("Data tidak ditemukan");
  }

  closeKegiatanDetail();

  (async () => {
    // 🔥 pastikan KERJASAMA sudah ada
    if (!window.KERJASAMA || window.KERJASAMA.length === 0) {
      if (typeof loadKerjasamaFromSheet === "function") {
        await loadKerjasamaFromSheet();
      }
    }

    editKegiatan(k.row);

    // 🔥 set mitra SETELAH dropdown siap
    setMitraForEdit(k.no);

    hideLoading();
  })();
}

async function editKegiatan(sheetRow) {  // ← TAMBAHKAN async
  bindKegiatanForm();

  const k = KEGIATAN.find((x) => Number(x.row) === Number(sheetRow));
  if (!k) return;

  document.getElementById("kegiatanIndex").value = sheetRow;

  k_no.value = k.no || "";
  k_mitra.value = k.mitra || "";
  k_tanggal.value = toInputDate(k.tanggal);
  k_tingkat.value = k.tingkat || "";
  
  // 🔥 Tambahkan await untuk fungsi async
  await populateJenisMitraSelect(k.jenisMitra || "");  // ← TAMBAHKAN await
  k_jenis_dokumen.value = k.jenisDokumen || "";
  await populateBentukKegiatanSelect(k.bentuk || "");  // ← TAMBAHKAN await
  k_bidang.value = k.bidang || "";
  renderPendanaanDropdown((k.pendanaan || "").trim());
  renderFakultasDropdown((k.fakultas || "").trim());
  renderProdiDropdown((k.pj || "").trim());
  
  k_tahun.value = k.tahun || "";
  k_status.value = k.status || "";
  k_simkerma.value = k.simkerma || "";
  k_cek_laporan.value = k.cekLaporan || "";
  k_link_simkerma.value = k.linkSimkerma || "";
  k_laporan.value = k.laporan || "";
  k_dokumen.value = k.dokumen || "";
  k_deskripsi.value = k.deskripsi || "";
  k_catatan.value = k.catatan || "";

  document.getElementById("kegiatan-modal").classList.remove("hidden");
  document.getElementById("kegiatan-modal").classList.add("flex");
}

async function saveKegiatan() {
  showLoading("Menyimpan data kegiatan...");

  const index = document.getElementById("kegiatanIndex").value;
  const isCreate = index === "";

  const payload = {
    action: isCreate ? "create" : "update",
    sheet: "INPUT KEGIATAN",
    row: isCreate ? undefined : Number(index),
    data: {
      no: k_no.value,
      mitra: k_mitra.value,
      tanggal: fromInputDate(k_tanggal.value),
      tingkat: k_tingkat.value,
      jenisMitra: k_jenis_mitra.value,
      jenisDokumen: k_jenis_dokumen.value,
      bentuk: k_bentuk.value,
      bidang: k_bidang.value,
      pendanaan: k_pendanaan.value,
      fakultas: k_fakultas.value,
      pj: k_pj.value,
      tahun: k_tahun.value,

      // 🔐 PROTEKSI ROLE
      status: isAdmin() ? k_status?.value : "Proses",

      simkerma: k_simkerma.value,
      cekLaporan: k_cek_laporan.value,
      linkSimkerma: isAdmin() ? k_link_simkerma?.value : "",
      laporan: k_laporan.value,
      dokumen: k_dokumen.value,
      deskripsi: k_deskripsi.value,
      catatan: isAdmin() ? k_catatan?.value : "",
    },
  };

  try {
    await fetch(API.kegiatan, {
      method: "POST",
      mode: "no-cors", // 🔥 WAJIB (frontend lokal)
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    await loadKegiatanFromSheet(); // 🔄 refresh dari sheet
    // 🔥 TAMBAH INI: Refresh dashboard feed
    if (typeof loadDashboardFeed === "function") {
      await loadDashboardFeed();
    }
    closeKegiatanForm();
  } catch (err) {
    console.error("saveKegiatan error:", err);
    alert("Gagal menyimpan kegiatan");
  } finally {
    hideLoading();
  }
}

async function deleteKegiatan(sheetRow) {
  if (!confirm("Hapus kegiatan ini?")) return;

  showLoading("Menghapus kegiatan...");

  try {
    await fetch(API.kegiatan, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete",
        sheet: "INPUT KEGIATAN",
        row: Number(sheetRow),
      }),
    });

    await loadKegiatanFromSheet();

    // 🔥 TAMBAH INI: Refresh dashboard feed
    if (typeof loadDashboardFeed === "function") {
      await loadDashboardFeed();
    }
  } finally {
    hideLoading();
  }
}

/* ===============================
   FORMAT TANGGAL → "5 Mei 2026" (Indonesia)
   🔥 AUTO-DETECT: DD/MM/YYYY atau MM/DD/YYYY
=============================== */
function formatTanggal(val) {
  if (!val || val === "-") return "-";

  const BULAN = [
    "Januari","Februari","Maret","April","Mei","Juni",
    "Juli","Agustus","September","Oktober","November","Desember"
  ];

  let d, m, y;

  if (typeof val === "string") {
    val = val.trim();

    // ISO 8601 → parse ke local time
    if (val.includes("T")) {
      const dt = new Date(val);
      if (!isNaN(dt)) {
        d = dt.getDate();
        m = dt.getMonth();
        y = dt.getFullYear();
        return `${d} ${BULAN[m]} ${y}`;
      }
    }

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const [yr, mo, dy] = val.split("-");
      return `${parseInt(dy)} ${BULAN[parseInt(mo)-1]} ${yr}`;
    }

    // 🔥 AUTO-DETECT: DD/MM/YYYY atau MM/DD/YYYY
    const p = val.split("/");
    if (p.length === 3) {
      const part1 = parseInt(p[0]);
      const part2 = parseInt(p[1]);
      const yr = p[2];

      // 🔍 Deteksi format berdasarkan nilai
      if (part1 > 12) {
        // part1 > 12 → pasti DD/MM/YYYY (contoh: 18/6/2026)
        d = part1;
        m = part2 - 1;
      } else if (part2 > 12) {
        // part2 > 12 → pasti MM/DD/YYYY (contoh: 6/18/2026)
        m = part1 - 1;
        d = part2;
      } else {
        // Keduanya <= 12 → asumsikan MM/DD/YYYY (format database)
        // Contoh: 5/2/2026 = 2 Mei 2026
        m = part1 - 1;
        d = part2;
      }

      if (m >= 0 && m < 12 && d > 0 && d <= 31) {
        return `${d} ${BULAN[m]} ${yr}`;
      }
    }
  }

  if (val instanceof Date && !isNaN(val)) {
    return `${val.getDate()} ${BULAN[val.getMonth()]} ${val.getFullYear()}`;
  }

  return val;
}

/* ===============================
   TO INPUT DATE → YYYY-MM-DD (untuk date picker)
   🔥 KUNCI: gunakan LOCAL TIME, bukan UTC!
=============================== */
function toInputDate(val) {
  if (!val) return "";

  // 1️⃣ Date object → LOCAL time (bukan toISOString yang UTC!)
  if (val instanceof Date && !isNaN(val)) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // 2️⃣ Number (timestamp / serial)
  if (typeof val === "number") {
    const dt = new Date(val);
    if (!isNaN(dt)) {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, "0");
      const d = String(dt.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }

  // 3️⃣ String
  if (typeof val === "string") {
    val = val.trim();

    // Sudah YYYY-MM-DD → langsung return
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;

    // 🔥 ISO 8601 → parse ke Date, lalu ambil LOCAL date
    // JANGAN pakai toISOString() karena itu UTC!
    if (val.includes("T")) {
      const dt = new Date(val);
      if (!isNaN(dt)) {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const d = String(dt.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
      }
    }

    // 🔥 MM/DD/YYYY → konversi LANGSUNG tanpa Date object
    const p = val.split("/");
    if (p.length === 3) {
      const mm = p[0].padStart(2, "0");
      const dd = p[1].padStart(2, "0");
      const yyyy = p[2].length === 2 ? "20" + p[2] : p[2];
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  console.warn("Tanggal tidak dikenali:", val);
  return "";
}

/* ===============================
   FROM INPUT DATE → MM/DD/YYYY (untuk simpan ke DB)
=============================== */
function fromInputDate(val) {
  if (!val) return "";
  const parts = val.split("-");
  if (parts.length !== 3) return "";
  const [y, m, d] = parts;
  return `${m}/${d}/${y}`;
}

/* ===============================
   FORMAT TANGGAL → MM/DD/YYYY (untuk tabel)
=============================== */
function formatTanggalMMDDYYYY(val) {
  if (!val || val === "-") return "-";

  let d, m, y;

  if (typeof val === "string") {
    val = val.trim();

    // ISO 8601
    if (val.includes("T")) {
      const dt = new Date(val);
      if (!isNaN(dt)) {
        m = String(dt.getMonth() + 1).padStart(2, "0");
        d = String(dt.getDate()).padStart(2, "0");
        y = dt.getFullYear();
        return `${m}/${d}/${y}`;
      }
    }

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const [yr, mo, dy] = val.split("-");
      return `${mo}/${dy}/${yr}`;
    }

    // 🔥 AUTO-DETECT: DD/MM/YYYY atau MM/DD/YYYY
    const p = val.split("/");
    if (p.length === 3) {
      const part1 = parseInt(p[0]);
      const part2 = parseInt(p[1]);
      const yr = p[2];

      if (part1 > 12) {
        // DD/MM/YYYY → convert ke MM/DD/YYYY
        m = String(part2).padStart(2, "0");
        d = String(part1).padStart(2, "0");
      } else if (part2 > 12) {
        // MM/DD/YYYY → tetap
        m = String(part1).padStart(2, "0");
        d = String(part2).padStart(2, "0");
      } else {
        // Keduanya ≤ 12 → asumsikan MM/DD/YYYY
        m = String(part1).padStart(2, "0");
        d = String(part2).padStart(2, "0");
      }

      return `${m}/${d}/${yr}`;
    }
  }

  if (val instanceof Date && !isNaN(val)) {
    m = String(val.getMonth() + 1).padStart(2, "0");
    d = String(val.getDate()).padStart(2, "0");
    y = val.getFullYear();
    return `${m}/${d}/${y}`;
  }

  return val;
}

async function loadKegiatanFromSheet() {
  showLoading("Memuat data kegiatan...");

  try {
    const res = await fetch(API.kegiatan);
    if (!res.ok) throw new Error("HTTP " + res.status);

    const json = await res.json();
    
    // 🔥 REVERSE: Data terbaru (row terbesar) tampil di atas
    KEGIATAN = Array.isArray(json) ? json.reverse() : [];
    
    // ALTERNATIF: Jika ingin sort berdasarkan tanggal (terbaru dulu):
    // KEGIATAN = Array.isArray(json) ? json 
    //   .sort((a, b) => new Date(b.tanggal || 0) - new Date(a.tanggal || 0)) 
    //   : [];

    console.log("KEGIATAN from sheet:", KEGIATAN);

    renderKegiatanTable();
    renderDashboardRekapBidang(); // 🔥 TETAP
    loadDashboardFeed(); // 🔔 refresh feed setelah data masuk

    // 🔥 BUILD MITRA SETELAH KEGIATAN PASTI ADA
    if (typeof buildMitraFromKegiatan === "function") {
      buildMitraFromKegiatan();
      renderMitraGroupedTable();
    }
    // 🔥 POPULATE DROPDOWN FILTER SETELAH DATA SIAP
    populateColumnFilters();

    // 🔥 UPDATE BADGE NOTIFIKASI STATUS KOSONG SETELAH DATA DIMUAT
    updateKegiatanStatusBadge();

    // =====================================================
    // 🔥 AUTO EDIT JIKA DATANG DARI REKAP (TAMBAHAN BARU)
    // =====================================================
    if (window.__EDIT_FROM_REKAP_ROW__) {
      const row = window.__EDIT_FROM_REKAP_ROW__;
      window.__EDIT_FROM_REKAP_ROW__ = null;

      setTimeout(async () => {
        if (!window.KERJASAMA || window.KERJASAMA.length === 0) {
          if (typeof loadKerjasamaFromSheet === "function") {
            await loadKerjasamaFromSheet();
          }
        }

        if (typeof editKegiatan === "function") {
          editKegiatan(row);
        }

        const k = KEGIATAN.find((x) => Number(x.row) === Number(row));
        if (k && typeof setMitraForEdit === "function") {
          setMitraForEdit(k.no);
        }
      }, 200);
    }
    // =====================================================

    return KEGIATAN; // ✅ TETAP
  } catch (err) {
    console.error("loadKegiatanFromSheet error:", err);
    KEGIATAN = [];
    renderKegiatanTable();
    return []; // ✅ TETAP
  } finally {
    hideLoading(); // 🔥 GLOBAL LOADING DI SINI
  }
}

/* ===============================
   BAGIAN DROPDOWN DARI KERJASAMA.JS KE KEGIATAN.JS
================================ */
function kegiatanPopulateMitraDropdown() {
  const dropdown = document.getElementById("k-no-dropdown");
  if (!dropdown) return;

  dropdown.innerHTML = "";

  if (!window.KERJASAMA || window.KERJASAMA.length === 0) {
    console.warn("KERJASAMA kosong / belum diload");
    return;
  }

  const unique = new Set();

  window.KERJASAMA.forEach((k) => {
    if (!k.mitra) return;

    const nama = k.mitra.trim();
    if (unique.has(nama)) return;
    unique.add(nama);

    const item = document.createElement("div");
    item.textContent = nama;
    item.className = "px-3 py-2 cursor-pointer hover:bg-purple-100";

    item.onclick = () => {
      document.getElementById("k-no-search").value = nama;
      document.getElementById("k-no").value = nama;
      kegiatanToggleMitraDropdown(false);
    };

    dropdown.appendChild(item);
  });

  console.log("Dropdown mitra terisi:", dropdown.children.length);
}
/* ===============================
   GENERIC AUTOCOMPLETE KEGIATAN
=============================== */

// Cache data untuk setiap field autocomplete
const KEGIATAN_AUTOCOMPLETE_DATA = {
  jenisMitra: [],
  bentuk: [],
  pendanaan: [],
  fakultas: [],
  pj: []
};

// Set data untuk field tertentu
function setKegiatanAutocompleteData(fieldId, dataArray) {
  KEGIATAN_AUTOCOMPLETE_DATA[fieldId] = (dataArray || []).filter(Boolean);
}

// Tambahkan fungsi helper di atas kegiatanFilterAutocomplete
function fieldIdToElementId(fieldId) {
  // Convert camelCase to kebab-case
  // jenisMitra → jenis-mitra
  return fieldId.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}
// Filter dropdown berdasarkan keyword
function kegiatanFilterAutocomplete(fieldId, forceShow = false) {
  const elementId = fieldIdToElementId(fieldId);
  const input = document.getElementById(`k-${elementId}-search`);
  const dropdown = document.getElementById(`k-${elementId}-dropdown`);
  
  if (!input || !dropdown) {
    console.error(`❌ Element tidak ditemukan untuk field: ${fieldId} (looking for: k-${elementId}-search)`);
    return;
  }

  const data = KEGIATAN_AUTOCOMPLETE_DATA[fieldId] || [];
  const keyword = input.value.toLowerCase().trim();

  console.log(`🔍 Filter autocomplete [${fieldId}]:`, {
    dataCount: data.length,
    keyword: keyword,
    forceShow: forceShow,
    data: data
  });

  const filtered = keyword
    ? data.filter(x => x.toLowerCase().includes(keyword))
    : data;

  dropdown.innerHTML = "";

  if (!filtered.length) {
    if (forceShow && data.length > 0) {
      const div = document.createElement("div");
      div.textContent = "Tidak ada hasil";
      div.className = "px-3 py-2 text-sm text-gray-500";
      dropdown.appendChild(div);
      dropdown.classList.remove("hidden");
    } else {
      dropdown.classList.add("hidden");
    }
    return;
  }

  filtered.forEach(item => {
    const div = document.createElement("div");
    div.textContent = item;
    div.className = "px-3 py-2 text-sm cursor-pointer hover:bg-purple-100";

    div.onmousedown = (e) => {
      e.preventDefault();
      input.value = item;
      
      // 🔥 FIX: Gunakan elementId (bukan fieldId) untuk hidden input
      const hiddenInput = document.getElementById(`k-${elementId}`);
      if (hiddenInput) hiddenInput.value = item;
      
      dropdown.classList.add("hidden");
      
      input.dispatchEvent(new Event("change", { bubbles: true }));
      
      console.log(`✅ Item dipilih: ${item}, hidden input k-${elementId} = ${hiddenInput?.value}`);
    };

    dropdown.appendChild(div);
  });

  dropdown.classList.remove("hidden");
  console.log(`✅ Dropdown [${fieldId}] ditampilkan dengan ${filtered.length} item`);
}

// Update juga kegiatanShowAutocomplete
function kegiatanShowAutocomplete(fieldId) {
  console.log(`👆 Show autocomplete untuk: ${fieldId}`);
  
  const data = KEGIATAN_AUTOCOMPLETE_DATA[fieldId] || [];
  if (data.length === 0) {
    console.warn(`⚠️ Data untuk ${fieldId} masih kosong!`);
  }
  
  kegiatanFilterAutocomplete(fieldId, true);
}

// Update event listener click outside
// Update event listener click outside
document.addEventListener("click", (e) => {
  // 🔥 Cek apakah modal kegiatan sedang terbuka
  const modal = document.getElementById("kegiatan-modal");
  if (!modal || modal.classList.contains("hidden")) {
    return; // Jangan jalankan jika modal tertutup
  }
  
  const fields = ["jenisMitra", "bentuk", "pendanaan", "fakultas", "pj"];
  fields.forEach(fieldId => {
    const elementId = fieldIdToElementId(fieldId);
    const wrapper = document.getElementById(`${elementId}-wrapper`);
    const dropdown = document.getElementById(`k-${elementId}-dropdown`);
    
    if (wrapper && dropdown && !wrapper.contains(e.target)) {
      dropdown.classList.add("hidden");
    }
  });
});
function kegiatanToggleMitraDropdown(show) {
  const dropdown = document.getElementById("k-no-dropdown");
  if (!dropdown) return;

  dropdown.classList.toggle("hidden", !show);
}

function kegiatanFilterMitraDropdown() {
  const input = document.getElementById("k-no-search");
  const dropdown = document.getElementById("k-no-dropdown");
  if (!input || !dropdown) return;

  const q = input.value.toLowerCase();

  kegiatanToggleMitraDropdown(true);

  Array.from(dropdown.children).forEach((item) => {
    item.style.display = item.textContent.toLowerCase().includes(q)
      ? "block"
      : "none";
  });
}

async function setMitraForEdit(nama) {
  await waitForData("KERJASAMA");

  const search = document.getElementById("k-no-search");
  const hidden = document.getElementById("k-no");

  if (!search || !hidden) return;

  search.value = nama || "";
  hidden.value = nama || "";

  kegiatanPopulateMitraDropdown();
  kegiatanToggleMitraDropdown(false);
}

/*==============================
  DROPDOWN JENIS MITRA → AUTOCOMPLETE (ASYNC)
===============================*/
/*==============================
  DROPDOWN JENIS MITRA → AUTOCOMPLETE (SIMPLE VERSION)
===============================*/
function populateJenisMitraSelect(selectedValue = "") {
  const data = (window.JENIS_MITRA || [])
    .map(item => item.nama)
    .filter(Boolean)
    .sort();

  console.log("📋 Jenis Mitra dari MASTER:", data);

  setKegiatanAutocompleteData("jenisMitra", data);

  const searchInput = document.getElementById("k-jenis-mitra-search");
  const hiddenInput = document.getElementById("k-jenis-mitra");

  if (searchInput) searchInput.value = selectedValue || "";
  if (hiddenInput) hiddenInput.value = selectedValue || "";
}

/*==============================
  DROPDOWN BENTUK KEGIATAN → AUTOCOMPLETE
===============================*/
function populateBentukKegiatanSelect(selectedValue = "") {
  const data = window.BENTUK_KEGIATAN || [];
  const namaList = data.map(item => item.nama || item.nama_bentuk || item).filter(Boolean);
  
  setKegiatanAutocompleteData("bentuk", namaList);

  const searchInput = document.getElementById("k-bentuk-search");
  const hiddenInput = document.getElementById("k-bentuk");
  
  if (searchInput && selectedValue) searchInput.value = selectedValue;
  if (hiddenInput && selectedValue) hiddenInput.value = selectedValue;
}

/*==============================
  DROPDOWN PENDANAAN → AUTOCOMPLETE
===============================*/
function renderPendanaanDropdown(selectedValue = "") {
  const namaList = PENDANAAN.map(p => (p.nama || "").trim()).filter(Boolean);
  setKegiatanAutocompleteData("pendanaan", namaList);

  const searchInput = document.getElementById("k-pendanaan-search");
  const hiddenInput = document.getElementById("k-pendanaan");
  
  if (searchInput && selectedValue) searchInput.value = selectedValue;
  if (hiddenInput && selectedValue) hiddenInput.value = selectedValue;
}

/*==============================
  DROPDOWN FAKULTAS → AUTOCOMPLETE
===============================*/
function renderFakultasDropdown(selectedValue = "") {
  const namaList = FAKULTAS.map(f => (f.nama || "").trim()).filter(Boolean);
  setKegiatanAutocompleteData("fakultas", namaList);

  const searchInput = document.getElementById("k-fakultas-search");
  const hiddenInput = document.getElementById("k-fakultas");
  
  if (searchInput && selectedValue) searchInput.value = selectedValue;
  if (hiddenInput && selectedValue) hiddenInput.value = selectedValue;
}

/*==============================
  DROPDOWN PRODI/PJ → AUTOCOMPLETE
===============================*/
function renderProdiDropdown(selectedValue = "") {
  const namaList = PRODI.map(p => (p.nama || "").trim()).filter(Boolean);
  setKegiatanAutocompleteData("pj", namaList);

  const searchInput = document.getElementById("k-pj-search");
  const hiddenInput = document.getElementById("k-pj");
  
  if (searchInput && selectedValue) searchInput.value = selectedValue;
  if (hiddenInput && selectedValue) hiddenInput.value = selectedValue;
}

/* ===============================
   FORMAT TANGGAL
=============================== */
function bindTanggalToTahun() {
  const tanggal = document.getElementById("k-tanggal");
  const tahun = document.getElementById("k-tahun");

  if (!tanggal || !tahun) return;

  tanggal.addEventListener("change", () => {
    if (!tanggal.value) {
      tahun.value = "";
      return;
    }

    // format date: YYYY-MM-DD
    const year = new Date(tanggal.value).getFullYear();
    tahun.value = year;
  });
}
/* ===============================
   SIMKERMA OTOMATIS
=============================== */
function syncSimkermaWithLink() {
  const linkInput = document.getElementById("k-link-simkerma");
  const simkermaSelect = document.getElementById("k-simkerma");

  if (!linkInput || !simkermaSelect) return;

  const link = linkInput.value.trim();

  if (link !== "") {
    simkermaSelect.value = "Sudah";
  } else {
    simkermaSelect.value = "Belum";
  }

  // pastikan tidak bisa diedit
  simkermaSelect.disabled = true;
}

/* ===============================
   PAGINATION KEGIATAN (ADVANCED)
=============================== */
function renderKegiatanPagination(total) {
  const pagination = document.getElementById("kegiatan-pagination");
  const info = document.getElementById("kegiatan-info");

  const pageCount = Math.ceil(total / KEGIATAN_PER_PAGE);
  if (!pagination || !info) return;

  pagination.innerHTML = "";

  info.textContent = total
    ? `Menampilkan ${(KEGIATAN_PAGE - 1) * KEGIATAN_PER_PAGE + 1}
       - ${Math.min(
         KEGIATAN_PAGE * KEGIATAN_PER_PAGE,
         total,
       )} dari ${total} data`
    : "Menampilkan 0 data";

  const maxVisible = 5;
  let start = Math.max(1, KEGIATAN_PAGE - Math.floor(maxVisible / 2));
  let end = Math.min(pageCount, start + maxVisible - 1);

  if (end - start < maxVisible - 1) {
    start = Math.max(1, end - maxVisible + 1);
  }

  // ⬅ Prev
  pagination.innerHTML += `
    <button onclick="goToKegiatanPage(${Math.max(1, KEGIATAN_PAGE - 1)})"
      class="px-3 py-1 border rounded-lg hover:bg-gray-100">
      ◀
    </button>
  `;

  // Page 1
  if (start > 1) {
    pagination.innerHTML += kegiatanPageButton(1);
    if (start > 2) pagination.innerHTML += kegiatanEllipsis();
  }

  // Middle pages
  for (let i = start; i <= end; i++) {
    pagination.innerHTML += kegiatanPageButton(i);
  }

  // Last page
  if (end < pageCount) {
    if (end < pageCount - 1) pagination.innerHTML += kegiatanEllipsis();
    pagination.innerHTML += kegiatanPageButton(pageCount);
  }

  // Next ➡
  pagination.innerHTML += `
    <button onclick="goToKegiatanPage(${Math.min(
      pageCount,
      KEGIATAN_PAGE + 1,
    )})"
      class="px-3 py-1 border rounded-lg hover:bg-gray-100">
      ▶
    </button>
  `;
}

/* ===============================
   PAGINATION UTIL KEGIATAN
=============================== */
function kegiatanPageButton(page) {
  return `
    <button onclick="goToKegiatanPage(${page})"
      class="px-3 py-1 rounded-lg border
      ${
        page === KEGIATAN_PAGE
          ? "bg-purple-600 text-white"
          : "hover:bg-gray-100"
      }">
      ${page}
    </button>
  `;
}

function kegiatanEllipsis() {
  return `<span class="px-2 text-gray-400">...</span>`;
}

function goToKegiatanPage(page) {
  KEGIATAN_PAGE = page;
  renderKegiatanTable();
}

function bindKegiatanForm() {
  window.k_no = document.getElementById("k-no");
  window.k_mitra = document.getElementById("k-mitra");
  window.k_tanggal = document.getElementById("k-tanggal");
  window.k_tingkat = document.getElementById("k-tingkat");
  window.k_jenis_mitra = document.getElementById("k-jenis-mitra");
  window.k_jenis_dokumen = document.getElementById("k-jenis-dokumen");
  window.k_bentuk = document.getElementById("k-bentuk");
  window.k_bidang = document.getElementById("k-bidang");
  window.k_pendanaan = document.getElementById("k-pendanaan");
  window.k_fakultas = document.getElementById("k-fakultas");
  window.k_pj = document.getElementById("k-pj");
  window.k_tahun = document.getElementById("k-tahun");
  window.k_status = document.getElementById("k-status");
  window.k_simkerma = document.getElementById("k-simkerma");
  window.k_cek_laporan = document.getElementById("k-cek-laporan");
  window.k_link_simkerma = document.getElementById("k-link-simkerma");
  window.k_laporan = document.getElementById("k-laporan");
  window.k_dokumen = document.getElementById("k-dokumen");
  window.k_deskripsi = document.getElementById("k-deskripsi");
  window.k_catatan = document.getElementById("k-catatan");
  // ===============================
  // 🔥 SIMKERMA AUTO SYNC (INI INTINYA)
  // ===============================
  if (window.k_link_simkerma && window.k_simkerma) {
    window.k_link_simkerma.addEventListener("input", syncSimkermaWithLink);

    // ⬅️ penting: set kondisi awal (edit / load data)
    syncSimkermaWithLink();
  }
}
/* ===============================
    CEK ADMIN
=============================== */
function isAdmin() {
  const role = (localStorage.getItem("role") || "").toLowerCase().trim();
  return role === "admin";
}
function applyRoleToForm() {
  if (!isAdmin()) {
    const status = document.getElementById("admin-only-status");
    const link = document.getElementById("admin-only-link");
    const catatan = document.getElementById("admin-only-catatan");

    if (status) status.style.display = "none";
    if (link) link.style.display = "none";
    if (catatan) catatan.style.display = "none";
  }
}

/* ===============================
   SAVE DETAIL (ADMIN ONLY)
=============================== */
async function saveDetailAdmin() {
  if (!isAdmin()) {
    alert("Akses ditolak");
    return;
  }

  const statusEl = document.getElementById("detail-status");
  const linkEl = document.getElementById("detail-link-simkerma");
  const catatanEl = document.getElementById("detail-catatan");

  const payload = {
    action: "update",
    sheet: "INPUT KEGIATAN",
    row: Number(DETAIL_INDEX),
    data: {
      status: statusEl ? statusEl.value : "",
      linkSimkerma: linkEl ? linkEl.value : "",
      catatan: catatanEl ? catatanEl.value : "",
    },
  };

  // 🔥 TAMBAHAN GLOBAL LOADING (TANPA UBAH STRUKTUR)
  showLoading("Menyimpan perubahan...");

  try {
    await fetch(API.kegiatan, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    await loadKegiatanFromSheet();
    closeKegiatanDetail();
    alert("Berhasil disimpan");
  } catch (err) {
    console.error(err);
    alert("Gagal menyimpan");
  } finally {
    hideLoading(); // 🔥 PASTI HILANG, SUKSES / GAGAL
  }
}

/* ===============================
   CLOSE DROPDOWN SAAT KLIK LUAR
=============================== */
document.addEventListener("click", (e) => {
  const wrapper = document.getElementById("mitra-wrapper");
  if (wrapper && !wrapper.contains(e.target)) {
    kegiatanToggleMitraDropdown(false);
  }
});
/* ===============================
   NOTIFIKASI STATUS KEGIATAN (POPUP)
=============================== */
function updateKegiatanStatusBadge() {
  const badge = document.getElementById("kegiatan-status-badge");
  const popup = document.getElementById("kegiatanStatusPopup");
  const statusList = document.getElementById("kegiatanStatusList");

  // Jika bukan admin, sembunyikan semua
  if (!isAdmin()) {
    if (badge) badge.classList.add("hidden");
    if (popup) popup.classList.add("hidden");
    return;
  }

  // Hitung jumlah per status
  const statusCounts = {
    "Proses": 0,
    "Direvisi": 0,
    "Belum Sesuai": 0,
    "Belum Laporan": 0
  };

  KEGIATAN.forEach(k => {
    const status = (k.status || "").trim();
    if (statusCounts.hasOwnProperty(status)) {
      statusCounts[status]++;
    }
  });

  // Total semua status
  const total = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

  // Update badge
  if (badge) {
    if (total > 0) {
      badge.textContent = total > 99 ? "99+" : total;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  // Update popup content
  if (statusList && popup) {
    if (total === 0) {
      statusList.innerHTML = `
        <div class="px-3 py-4 text-center">
          <div class="text-3xl mb-1">✅</div>
          <p class="text-xs text-slate-500">Semua kegiatan sudah sesuai</p>
        </div>
      `;
    } else {
      const statusConfig = {
        "Proses": { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", icon: "⏳", label: "Proses" },
        "Direvisi": { bg: "bg-yellow-50", border: "border-yellow-200", text: "text-yellow-700", icon: "📝", label: "Direvisi" },
        "Belum Sesuai": { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", icon: "❌", label: "Belum Sesuai" },
        "Belum Laporan": { bg: "bg-gray-50", border: "border-gray-200", text: "text-gray-700", icon: "📄", label: "Belum Laporan" }
      };

      let html = "";
      for (const [status, count] of Object.entries(statusCounts)) {
        if (count > 0) {
          const cfg = statusConfig[status];
          html += `
            <div onclick="filterByStatus('${status}')" 
                 class="flex items-center justify-between px-3 py-2 rounded-lg ${cfg.bg} border ${cfg.border} mb-1 cursor-pointer hover:shadow-md transition-all hover:scale-[1.02]">
              <div class="flex items-center gap-2">
                <span class="text-sm">${cfg.icon}</span>
                <span class="text-xs font-medium ${cfg.text}">${cfg.label}</span>
              </div>
              <span class="text-xs font-bold ${cfg.text} bg-white px-2 py-0.5 rounded-full border ${cfg.border}">
                ${count}
              </span>
            </div>
          `;
        }
      }
      statusList.innerHTML = html;
    }
  }

  // 🔥 PASTIKAN SETUP HANYA DIPANGGIL 1 KALI
  setupStatusPopupHover();
}

/* ===============================
   FILTER BERDASARKAN STATUS (KLIK POPUP)
=============================== */
function filterByStatus(status) {
  const popup = document.getElementById("kegiatanStatusPopup");
  if (popup) popup.classList.add("hidden");
  
  loadPage('kegiatan');
  
  setTimeout(() => {
    const filterDropdown = document.getElementById("filter-keterangan");
    if (filterDropdown) {
      filterDropdown.value = status;
      filterDropdown.dispatchEvent(new Event('change'));
    }
    
    const tableBody = document.getElementById("kegiatan-body");
    if (tableBody) {
      tableBody.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 300);
}

/* ===============================
   HOVER POPUP HANDLER (ANTI FLICKER & ANTI MULTIPLE BINDING)
=============================== */
let popupTimeout;
let isHoveringWrapper = false;
let isHoveringPopup = false;
let isPopupHoverSetup = false; // 🔥 FLAG PENTING: Mencegah event listener menumpuk

function setupStatusPopupHover() {
  // 🔥 Jika sudah disetup, JANGAN lakukan lagi (ini yang memperbaiki bug flicker)
  if (isPopupHoverSetup) return;
  
  const wrapper = document.getElementById("kegiatanMenuWrapper");
  const popup = document.getElementById("kegiatanStatusPopup");

  if (!wrapper || !popup) return;

  function checkHoverState() {
    if (isHoveringWrapper || isHoveringPopup) {
      clearTimeout(popupTimeout);
      popup.classList.remove("hidden");
      
      // Posisi dinamis menempel pada menu (overlap -2px agar tidak ada celah)
      const rect = wrapper.getBoundingClientRect();
      popup.style.top = (rect.top + window.scrollY) + 'px';
      popup.style.left = (rect.right + window.scrollX - 2) + 'px'; 
    } else {
      popupTimeout = setTimeout(() => {
        popup.classList.add("hidden");
      }, 300); // Delay 300ms agar transisi mouse mulus
    }
  }

  // 1. Event pada Menu Wrapper (Sidebar)
  wrapper.addEventListener("mouseenter", () => {
    isHoveringWrapper = true;
    checkHoverState();
  });
  
  wrapper.addEventListener("mouseleave", () => {
    isHoveringWrapper = false;
    checkHoverState();
  });

  // 2. Event pada Popup itu sendiri
  popup.addEventListener("mouseenter", () => {
    isHoveringPopup = true;
    checkHoverState();
  });
  
  popup.addEventListener("mouseleave", () => {
    isHoveringPopup = false;
    checkHoverState();
  });

  // 3. Tutup popup jika user klik di area lain
  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target) && !popup.contains(e.target)) {
      isHoveringWrapper = false;
      isHoveringPopup = false;
      popup.classList.add("hidden");
    }
  });

  // 4. Update posisi saat scroll
  window.addEventListener("scroll", () => {
    if (!popup.classList.contains("hidden")) {
      const rect = wrapper.getBoundingClientRect();
      popup.style.top = (rect.top + window.scrollY) + 'px';
      popup.style.left = (rect.right + window.scrollX - 2) + 'px';
    }
  }, true);

  // 🔥 Tandai bahwa setup sudah selesai agar tidak dipanggil lagi
  isPopupHoverSetup = true;
}
