let IS_ADD_MODE = false; // 🔥 KHUSUS tambah kerjasama
let IS_ADD_MITRA_MODE = false; // 🔥 MODE TAMBAH MITRA BARU


/* ===============================
   HELPER DOM
================================ */
function getEditIndex() {
  return document.getElementById("editIndex");
}
/* ===============================
   🔥 HELPER: AMBIL TAHUN (dengan fallback ke tanggal)
================================ */
function getItemTahun(item) {
  if (item.tahunMulai && String(item.tahunMulai).trim() !== "" && String(item.tahunMulai).trim() !== "-") {
    return String(item.tahunMulai).trim();
  }
  if (item.tglMulai) {
    const d = new Date(item.tglMulai);
    if (!isNaN(d.getTime())) return String(d.getFullYear());
    const m = String(item.tglMulai).match(/(\d{4})/); // "15/03/2026" atau "2026-03-15"
    if (m) return m[1];
  }
  return "";
}
/* ===============================
   DATA KERJASAMA (MOCK)
=============================== */
window.KERJASAMA = [];

async function loadKerjasamaFromSheet() {
  showLoading("Memuat data kerjasama...");

  try {
    const res = await fetch(API.kerjasama);
    if (!res.ok) throw new Error("HTTP " + res.status);

    const json = await res.json();
    KERJASAMA = Array.isArray(json) ? json : json.data || [];

    console.log("KERJASAMA from sheet:", KERJASAMA);

    // 🔥 1. POPULATE FILTER DULU
    populateKerjasamaFilters();

    // 🔥 2. BIND EVENT LISTENER FILTER (TAMBAHKAN INI)
    bindFilterDropdowns();

    // 🔥 2. Render tabel utama
    renderKerjasamaTable();

    // 🔥 3. Render chart HANYA jika fungsinya ada (halaman analitik)
    // ✅ SESUDAH — hanya render chart jika canvas-nya BENAR-BENAR ada di halaman
if (typeof renderChartStatus === "function" && document.getElementById("chartStatusDokumen")) {
  try { renderChartStatus(); } catch (e) { console.warn("Chart status skip:", e); }
}
if (typeof renderChartSebaran === "function" && document.getElementById("chartSebaranDokumen")) {
  try { renderChartSebaran(); } catch (e) { console.warn("Chart sebaran skip:", e); }
}
if (typeof renderKalenderKerjasama === "function" && document.getElementById("kalenderKerjasama")) {
  try { renderKalenderKerjasama(); } catch (e) { console.warn("Kalender skip:", e); }
}
  } catch (err) {
    console.error("loadKerjasamaFromSheet error:", err);
    KERJASAMA = [];
    renderKerjasamaTable();
  } finally {
    hideLoading();
  }
}
/* ===============================
   CONFIG SEARCH & PAGINATION
=============================== */
let CURRENT_PAGE = 1;
const PER_PAGE = 50;
let SEARCH_KEY = "";


/* ===============================
   APPLY FILTER (GLOBAL + PER KOLOM)
=============================== */
function applyKerjasamaFilter() {
  // Update global search
  SEARCH_KEY = document.getElementById("searchKerjasama")?.value.toLowerCase() || "";
  
  // Reset ke halaman 1 saat filter berubah
  CURRENT_PAGE = 1;
  renderKerjasamaTable();
}

/* ===============================
   🔥 GET FILTERED DATA (DIPERBAIKI)
   - Tambah filter Tahun & Tingkat
=============================== */
function getFilteredData() {
  const role = (typeof getRole === "function") ? getRole() : "admin"; // 🔥 GUARD
  const username = localStorage.getItem("username");

  let data = KERJASAMA;

  if (role !== "admin") {
    data = data.filter(item =>
      item.created_by === username ||
      item.created_by === undefined
    );
  }

  const globalKeyword = SEARCH_KEY;

  const filterMitra     = (document.getElementById("filter-mitra")?.value || "").toLowerCase().trim();
  const filterBenua     = (document.getElementById("filter-benua")?.value || "").toLowerCase().trim();
  const filterNegara    = (document.getElementById("filter-negara")?.value || "").toLowerCase().trim();
  const filterJenisMitra= (document.getElementById("filter-jenis-mitra")?.value || "").toLowerCase().trim();
  const filterTahun     = (document.getElementById("filter-tahun")?.value || "").trim();
  const filterTingkat   = (document.getElementById("filter-tingkat")?.value || "").trim();

  return data.filter((item) => {
    const matchGlobal = !globalKeyword || Object.values(item).some((val) =>
      String(val ?? "").toLowerCase().includes(globalKeyword)
    );

    const matchMitra = !filterMitra || String(item.mitra ?? "").toLowerCase().includes(filterMitra);
    const matchBenua = !filterBenua || String(item.benua ?? "").trim().toLowerCase() === filterBenua;
    const matchNegara = !filterNegara || String(item.negara ?? "").trim().toLowerCase() === filterNegara;
    const matchJenisMitra = !filterJenisMitra || String(item.jenisMitra ?? "").trim().toLowerCase() === filterJenisMitra;

    // 🔥 FIX: pakai getItemTahun (fallback ke tglMulai)
    const matchTahun = !filterTahun || getItemTahun(item) === filterTahun;

    const matchTingkat = !filterTingkat || String(item.tingkat ?? "").trim().toLowerCase() === filterTingkat.toLowerCase();

    return matchGlobal && matchMitra && matchBenua && matchNegara &&
           matchJenisMitra && matchTahun && matchTingkat;
  });
}
/* ===============================
   🔥 POPULATE DROPDOWN FILTER DARI DATA (DIPERBAIKI)
   - Tambah populate Tahun & Tingkat
=============================== */
function populateKerjasamaFilters() {
  const benuaList = [...new Set(KERJASAMA.map(k => String(k.benua || "").trim()).filter(Boolean))].sort();
  const negaraList = [...new Set(KERJASAMA.map(k => String(k.negara || "").trim()).filter(Boolean))].sort();
  const jenisMitraList = [...new Set(KERJASAMA.map(k => String(k.jenisMitra || "").trim()).filter(Boolean))].sort();

  // 🔥 Tahun: pakai getItemTahun (bukan hanya k.tahunMulai)
  const tahunList = [...new Set(
    KERJASAMA.map(k => getItemTahun(k)).filter(Boolean)
  )].sort((a, b) => parseInt(b) - parseInt(a));

  // 🔥 Tingkat: merge hardcoded + data unik (biar tetap ada walau data kosong)
  const tingkatFromData = [...new Set(
    KERJASAMA.map(k => String(k.tingkat || "").trim()).filter(t => t && t !== "-")
  )];
  const tingkatBase = ["Lokal", "Nasional", "Internasional"];
  const tingkatList = [...new Set([...tingkatBase, ...tingkatFromData])].sort((a, b) => {
    const order = { "Lokal": 1, "Nasional": 2, "Internasional": 3 };
    return (order[a] || 99) - (order[b] || 99);
  });

  console.log("📋 Tahun unik:", tahunList, "| Tingkat:", tingkatList);

  const fillSelect = (id, items, placeholder = "Pilih...") => {
    const select = document.getElementById(id);
    if (!select) return;

    const currentValue = select.value;
    select.innerHTML = `<option value="">${placeholder}</option>`;

    items.forEach(item => {
      const opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      select.appendChild(opt);
    });

    if (currentValue && items.some(i => String(i).toLowerCase() === currentValue.toLowerCase())) {
      select.value = currentValue;
    }
  };

  fillSelect("filter-benua", benuaList, "Semua Benua");
  fillSelect("filter-negara", negaraList, "Semua Negara");
  fillSelect("filter-jenis-mitra", jenisMitraList, "Semua Jenis");
  fillSelect("filter-tahun", tahunList, "Semua Tahun");
  fillSelect("filter-tingkat", tingkatList, "Semua Tingkat");
}

/* ===============================
   🔥 RESET FILTERS (DIPERBAIKI)
   - Tambah reset Tahun & Tingkat
=============================== */
function resetKerjasamaFilters(event) {
  const ids = ["searchKerjasama", "filter-mitra", "filter-jumlah", 
               "filter-benua", "filter-negara", "filter-jenis-mitra", 
               "filter-tahun", "filter-tingkat"];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  SEARCH_KEY = "";
  CURRENT_PAGE = 1;
  renderKerjasamaTable();

  const btn = event?.target?.closest?.("button");
  if (btn) {
    btn.classList.add("scale-95");
    setTimeout(() => btn.classList.remove("scale-95"), 150);
  }
}
/* ===============================
   🔥 BIND FILTER DROPDOWNS & SEARCH (DIPERBAIKI)
   - Menambahkan event listener secara eksplisit agar filter pasti berfungsi
   - Tidak lagi bergantung 100% pada inline HTML attribute yang rentan typo
=============================== */
function bindFilterDropdowns() {
  const filterIds = [
    "searchKerjasama",
    "filter-mitra",
    "filter-jumlah",
    "filter-benua",
    "filter-negara",
    "filter-jenis-mitra",
    "filter-tahun",
    "filter-tingkat"
  ];

  filterIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      // Hapus listener lama untuk menghindari duplikasi event jika fungsi dipanggil berulang
      el.removeEventListener("input", applyKerjasamaFilter);
      el.removeEventListener("change", applyKerjasamaFilter);
      el.removeEventListener("keyup", applyKerjasamaFilter);

      // Pasang listener baru
      el.addEventListener("input", applyKerjasamaFilter);
      el.addEventListener("change", applyKerjasamaFilter);
      el.addEventListener("keyup", applyKerjasamaFilter);
    }
  });
  
  // Debug: Cek elemen mana yang berhasil dipasang
  const activeFilters = filterIds.filter(id => document.getElementById(id));
  console.log("✅ Event listener filter berhasil dipasang pada:", activeFilters);
}
/* ===============================
   GROUP BY MITRA
=============================== */
function groupKerjasamaByMitra(data) {
  return data.reduce((acc, d) => {
    const key = d.mitra || "Tanpa Mitra";
    if (!acc[key]) acc[key] = [];
    acc[key].push(d);
    return acc;
  }, {});
}
/* ===============================
   DOWNLOAD FILE
=============================== */
function downloadCSV() {
  const data = getFilteredData();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  const headers = [
    "Mitra",
    "Negara",
    "Mitra Terkait",
    "No Surat",
    "Jenis Dokumen",
    "Jenis Mitra",
    "Link File"
  ];

  const rows = data.map((d) => [
    d.mitra || "",
    d.negara || "",
    d.mitraTerkait || "",
    d.noSurat || "",
    d.jenisDokumen || "",
    d.jenisMitra || "",
    d.linkFile || ""
  ]);

  // 🔥 Membungkus nilai dengan tanda kutip untuk mencegah error jika ada koma di dalam data
  const csvContent =
    headers.join(",") + 
    "\n" + 
    rows.map((r) => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" }); // \uFEFF untuk support Excel UTF-8
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "data-kerjasama.csv";
  a.click();
  window.URL.revokeObjectURL(url);
}

function downloadExcel() {
  const data = getFilteredData();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  const formatted = data.map((d) => ({
    "Mitra": d.mitra || "",
    "Negara": d.negara || "",
    "Mitra Terkait": d.mitraTerkait || "",
    "No Surat": d.noSurat || "",
    "Jenis Dokumen": d.jenisDokumen || "",
    "Jenis Mitra": d.jenisMitra || "",
    "Link File": d.linkFile || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(formatted);
  
  // 🔥 Atur lebar kolom agar rapi dan "Link File" tidak terlalu sempit
  const colWidths = [
    { wch: 30 }, // Mitra
    { wch: 15 }, // Negara
    { wch: 30 }, // Mitra Terkait
    { wch: 20 }, // No Surat
    { wch: 25 }, // Jenis Dokumen
    { wch: 20 }, // Jenis Mitra
    { wch: 50 }  // Link File
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Kerjasama");

  XLSX.writeFile(workbook, "data-kerjasama.xlsx");
}

async function downloadPDF() {
  const data = getFilteredData();

  if (!data.length) {
    alert("Tidak ada data untuk didownload");
    return;
  }

  // 🔥 Gunakan orientation 'landscape' agar muat dengan 7 kolom
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const tableData = data.map((d) => [
    d.mitra || "",
    d.negara || "",
    d.mitraTerkait || "",
    d.noSurat || "",
    d.jenisDokumen || "",
    d.jenisMitra || "",
    d.linkFile || ""
  ]);

  doc.setFontSize(12);
  doc.text("Data Kerjasama", 14, 15);

  doc.autoTable({
    head: [["Mitra", "Negara", "Mitra Terkait", "No Surat", "Jenis Dokumen", "Jenis Mitra", "Link File"]],
    body: tableData,
    startY: 20,
    styles: { 
      fontSize: 7, 
      cellPadding: 2,
      overflow: 'linebreak'
    },
    columnStyles: {
      0: { cellWidth: 25 }, // Mitra
      1: { cellWidth: 15 }, // Negara
      2: { cellWidth: 25 }, // Mitra Terkait
      3: { cellWidth: 20 }, // No Surat
      4: { cellWidth: 25 }, // Jenis Dokumen
      5: { cellWidth: 20 }, // Jenis Mitra
      6: { cellWidth: 45, overflow: 'linebreak' } // Link File
    },
    margin: { top: 20, right: 10, bottom: 10, left: 10 }
  });

  doc.save("data-kerjasama.pdf");
}
/* ===============================
   RENDER TABLE
=============================== */
function renderKerjasamaTable() {
  const tbody = document.getElementById("kerjasama-body");
  if (!tbody) return;

  // 🔥 GUARD: ambil role sekali saja di awal
  const role = (typeof getRole === "function") ? getRole() : "admin";
  const filtered = getFilteredData();

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="p-4 text-center text-gray-500">
          Data tidak ditemukan
        </td>
      </tr>`;
    renderPagination(0);
    return;
  }

  // ===============================
  // GROUP BY MITRA
  // ===============================
  const grouped = groupKerjasamaByMitra(filtered);

  // 🔥 FILTER JUMLAH IMPLEMENTASI (SETELAH GROUPING!)
  const filterJumlah = document.getElementById("filter-jumlah")?.value || "";

  if (filterJumlah) {
    const targetJumlah = parseInt(filterJumlah);

    Object.keys(grouped).forEach(mitra => {
      if (grouped[mitra].length !== targetJumlah) {
        delete grouped[mitra];
      }
    });
  }

  const mitraList = Object.keys(grouped);

  if (mitraList.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="p-4 text-center text-gray-500">
          Data tidak ditemukan
        </td>
      </tr>`;
    renderPagination(0);
    return;
  }

  // ===============================
  // PAGINATION (PER MITRA)
  // ===============================
  const total = mitraList.length;
  const start = (CURRENT_PAGE - 1) * PER_PAGE;
  const pageMitra = mitraList.slice(start, start + PER_PAGE);

  // ❌ HAPUS BARIS INI (duplikat):
  // const role = getRole(); // admin | user

  // ===============================
  // RENDER TABLE
  // ===============================
  let html = "";

  pageMitra.forEach((mitra) => {
    const items = grouped[mitra];
    const first = items[0];
    const safeMitra = mitra.replace(/"/g, "&quot;");
    const jumlahImplementasi = items.length;

    html += `
      <tr class="bg-purple-50 font-semibold">
        <td class="p-3">${mitra}</td>
        <td class="p-3">${first.benua || "-"}</td>
        <td class="p-3">${first.negara || "-"}</td>
        <td class="p-3">${jumlahImplementasi} Kerjasama</td>
        <td class="p-3">${first.jenisMitra || "-"}</td>
        <td class="p-2 text-center">
          <button
            data-mitra="${safeMitra}"
            class="btn-toggle px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs"
          >
            Detail
          </button>
        </td>
      </tr>
    `;

    for (let i = 0; i < items.length; i++) {
      const d = items[i];
      html += `
  <tr class="border-b bg-gray-50 mitra-detail hidden"
      data-mitra="${safeMitra}">
    <td class="p-3 pl-6 text-sm">* ${d.mitraTerkait || "-"}</td>
    <td class="p-3 text-sm">${d.noSurat || "-"}</td>
    <td class="p-3 text-sm">${d.jenisDokumen || "-"}</td>
    <td class="p-3 text-sm">${d.tingkat || "-"}</td>
    <td class="p-3 text-sm">${d.status || "-"}</td>
    <td class="p-3 text-sm">
      ${d.tahunMulai || "-"} – ${d.tahunBerakhir || "-"}
      <div class="flex gap-2 mt-1">
        <button
          onclick="openDetailKerjasama(${d.row})"
          class="w-7 h-7 bg-indigo-100 text-indigo-600 rounded-lg"
        >🔍</button>
        <button
          onclick="openFile(${d.row})"
          class="w-7 h-7 bg-green-100 text-green-600 rounded-lg"
        >📎</button>

        ${role === "admin" ? `
          <button
            onclick="deleteKerjasama(${d.row})"
            class="w-7 h-7 bg-red-100 text-red-600 rounded-lg"
          >🗑️</button>
        ` : ''}
      </div>
    </td>
  </tr>
`;
    }
  });

  tbody.innerHTML = html;
  bindToggleButtons();
  renderPagination(total);
}

function bindToggleButtons() {
  document.querySelectorAll(".btn-toggle").forEach((btn) => {
    btn.onclick = () => {
      const mitra = btn.dataset.mitra;
      document
        .querySelectorAll(`.mitra-detail[data-mitra="${mitra}"]`)
        .forEach((row) => row.classList.toggle("hidden"));
    };
  });
}

/* ===============================
   PAGINATION
=============================== */
function renderPagination(total) {
  const pagination = document.getElementById("pagination");
  const info = document.getElementById("pagination-info");

  const pageCount = Math.ceil(total / PER_PAGE);
  if (!pagination || !info) return;

  pagination.innerHTML = "";

  info.textContent = total
    ? `Menampilkan ${(CURRENT_PAGE - 1) * PER_PAGE + 1}
       - ${Math.min(CURRENT_PAGE * PER_PAGE, total)} dari ${total} data`
    : "Menampilkan 0 data";

  const maxVisible = 5; // jumlah tombol tengah
  let start = Math.max(1, CURRENT_PAGE - Math.floor(maxVisible / 2));
  let end = Math.min(pageCount, start + maxVisible - 1);

  if (end - start < maxVisible - 1) {
    start = Math.max(1, end - maxVisible + 1);
  }

  // ⬅ Prev
  pagination.innerHTML += `
    <button onclick="goToPage(${Math.max(1, CURRENT_PAGE - 1)})"
      class="px-3 py-1 border rounded-lg hover:bg-gray-100">
      ◀
    </button>
  `;

  // Page 1
  if (start > 1) {
    pagination.innerHTML += pageButton(1);
    if (start > 2) pagination.innerHTML += ellipsis();
  }

  // Middle pages
  for (let i = start; i <= end; i++) {
    pagination.innerHTML += pageButton(i);
  }

  // Last page
  if (end < pageCount) {
    if (end < pageCount - 1) pagination.innerHTML += ellipsis();
    pagination.innerHTML += pageButton(pageCount);
  }

  // Next ➡
  pagination.innerHTML += `
    <button onclick="goToPage(${Math.min(pageCount, CURRENT_PAGE + 1)})"
      class="px-3 py-1 border rounded-lg hover:bg-gray-100">
      ▶
    </button>
  `;
}
function pageButton(page) {
  return `
    <button onclick="goToPage(${page})"
      class="px-3 py-1 rounded-lg border
      ${
        page === CURRENT_PAGE ? "bg-purple-600 text-white" : "hover:bg-gray-100"
      }">
      ${page}
    </button>
  `;
}

function ellipsis() {
  return `<span class="px-2 text-gray-400">...</span>`;
}

function goToPage(page) {
  CURRENT_PAGE = page;
  renderKerjasamaTable();
}

/* ===============================
   MODAL
=============================== */
let IS_EDIT_MODE = false;

async function openKerjasamaForm() {
  // 🔥 TAMBAHKAN INI - Tampilkan loading SEBELUM proses dimulai
  showLoading("Menyiapkan form...");
  
  // 🔥 1️⃣ RESET STATE
  IS_ADD_MODE = true;         // 🔥 MODE TAMBAH
  IS_EDIT_MODE = false;
  IS_ADD_MITRA_MODE = false;  // reset setiap buka form

  // 🔥 2️⃣ RESET FORM
  const editIndex = document.getElementById("editIndex");
  if (editIndex) editIndex.value = "";

  document.getElementById("modal-title").textContent = "Tambah Kerjasama";

  document
    .querySelectorAll(
      "#kerjasama-form input, #kerjasama-form textarea, #kerjasama-form select"
    )
    .forEach((el) => (el.value = ""));

  // 🔥 3️⃣ SET UI MODE (TAMBAH)
  setFormReadonly(false);
  document.getElementById("btn-edit").classList.add("hidden");
  document.getElementById("btn-save").classList.remove("hidden");

  try {
    // 🔥 4️⃣ LOAD SEMUA DATA AUTOCOMPLETE DULU
    showLoading("Memuat data negara...");
    loadBenuaDropdown();              // isi AUTOCOMPLETE_DATA.benua
    await loadCountryDropdown(true);  // isi AUTOCOMPLETE_DATA.negara
    
    showLoading("Memuat jenis mitra...");
    await initJenisMitraSelect();     // isi AUTOCOMPLETE_DATA.jenisMitra
    
    showLoading("Memuat data fakultas...");
    await renderFakultasSelect();     // isi AUTOCOMPLETE_DATA.unit
    
    // 🔥 5️⃣ LOAD DATA KERJASAMA DARI SHEET
    showLoading("Memuat data kerjasama...");
    await loadKerjasamaFromSheet();

    // 🔥 6️⃣ TAMPILKAN MODAL
    document.getElementById("kerjasama-modal").classList.remove("hidden");
  } catch (err) {
    console.error("Error di openKerjasamaForm:", err);
    alert("Gagal membuka form: " + err.message);
  } finally {
    // 🔥 PASTIKAN LOADING SELALU DITUTUP
    hideLoading();
  }
}

function closeKerjasamaForm() {
  document.getElementById("kerjasama-modal")?.classList.add("hidden");

  const ei = getEditIndex();
  if (ei) ei.value = "";

  document
    .querySelectorAll("#kerjasama-modal input, #kerjasama-modal textarea")
    .forEach((el) => (el.value = ""));
}

// panggil ini dari openKerjasamaForm() dan dari openDetailKerjasama()
async function loadCountryDropdown(force = false, currentValue = "") {
  const input = document.getElementById("negara");

  const COUNTRY_LIST = [
    "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",

  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei Darussalam",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",

  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Cote d'Ivoire",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",

  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",

  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",

  "Fiji",
  "Finland",
  "France",

  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",

  "Haiti",
  "Honduras",
  "Hungary",

  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",

  "Jamaica",
  "Japan",
  "Jordan",

  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",

  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",

  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",

  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",

  "Oman",

  "Pakistan",
  "Palau",
  "Palestine",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",

  "Qatar",

  "Romania",
  "Russia",
  "Rwanda",

  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",

  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",

  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",

  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",

  "Yemen",

  "Zambia",
  "Zimbabwe"
  ];

  // 🔥 LANGSUNG PAKAI FALLBACK (tanpa fetch API)
  setAutocompleteData("negara", COUNTRY_LIST.sort());
  console.log("Autocomplete negara siap (fallback):", COUNTRY_LIST.length);

  if (input && currentValue) input.value = currentValue;
}
function loadBenuaDropdown(currentValue = "") {
  const BENUA_LIST = [
    "Asia Tenggara", "Asia Timur", "Asia Selatan", "Asia Tengah", "Asia Barat (Timur Tengah)",
    "Eropa Barat", "Eropa Timur", "Eropa Utara", "Eropa Selatan",
    "Amerika Utara", "Amerika Tengah", "Amerika Selatan", "Karibia",
    "Afrika Utara", "Afrika Barat", "Afrika Tengah", "Afrika Timur", "Afrika Selatan",
    "Australia & Selandia Baru", "Melanesia", "Mikronesia", "Polinesia",
  ];

  setAutocompleteData("benua", BENUA_LIST);

  const input = document.getElementById("benua");
  if (input && currentValue) input.value = currentValue;

  console.log("Autocomplete benua siap:", BENUA_LIST.length);
}
// ===============================
// DATA MITRA UNTUK DROPDOWN
// ===============================
function getMitraList() {
  console.log("DEBUG KERJASAMA:", KERJASAMA);

  return [
    ...new Set(
      KERJASAMA.map((d) => d.mitra) // ⬅️ PASTIKAN KEY INI BENAR
        .filter(Boolean),
    ),
  ];
}

function filterMitraDropdown(forceShow = false) {
  // 🔒 BLOK SAAT MODE TAMBAH MITRA BARU
  if (IS_ADD_MITRA_MODE) return;

  const input = document.getElementById("mitra");
  const dropdown = document.getElementById("k-no-dropdown");
  if (!input || !dropdown) return;

  const keyword = input.value.toLowerCase();
  dropdown.innerHTML = "";

  const data = getMitraList();
  
  console.log("Mitra list:", data); // Debug

  const filtered = keyword
    ? data.filter((m) => m.toLowerCase().includes(keyword))
    : data;

  if (!filtered.length && !forceShow) {
    dropdown.classList.add("hidden");
    return;
  }

  // Render hasil filter
  filtered.forEach((nama) => {
    const item = document.createElement("div");
    item.textContent = nama;
    item.className = "px-3 py-2 text-sm cursor-pointer hover:bg-purple-100";

    item.onclick = () => {
      input.value = nama;
      dropdown.classList.add("hidden");
    };

    dropdown.appendChild(item);
  });

  // ➕ TAMBAH MENU "TAMBAH MITRA"
  const addItem = document.createElement("div");
  addItem.textContent = "+ Tambah Mitra Baru";
  addItem.className =
    "px-3 py-2 text-sm cursor-pointer font-semibold text-purple-700 hover:bg-purple-100 border-t mt-1";

  addItem.onclick = () => {
    IS_ADD_MITRA_MODE = true;
    dropdown.classList.add("hidden");
    input.value = "";
    input.focus();
    input.placeholder = "Ketik nama mitra baru...";
  };

  dropdown.appendChild(addItem);
  dropdown.classList.remove("hidden");
}

function showAllMitra() {
  if (
    IS_EDIT_MODE === true &&
    document.getElementById("btn-save").classList.contains("hidden")
  ) {
    return;
  }
  const input = document.getElementById("mitra");
  if (!input) return;

  input.value = "";
  filterMitraDropdown(true);
}
/* ===============================
   GENERIC AUTOCOMPLETE (Benua, Negara, Unit, Jenis Mitra, Jenis Dokumen)
=============================== */

// Cache data untuk setiap field autocomplete
const AUTOCOMPLETE_DATA = {
  benua: [],
  negara: [],
  unit: [],
  jenisMitra: [],
  
};

// Set data untuk field tertentu
function setAutocompleteData(fieldId, dataArray) {
  AUTOCOMPLETE_DATA[fieldId] = (dataArray || []).filter(Boolean);
}

// Filter dropdown berdasarkan keyword
function filterAutocomplete(fieldId, forceShow = false) {
  const input = document.getElementById(fieldId);
  const dropdown = document.getElementById(`${fieldId}-dropdown`);
  if (!input || !dropdown) return;

  const data = AUTOCOMPLETE_DATA[fieldId] || [];
  const keyword = input.value.toLowerCase().trim();

  const filtered = keyword
    ? data.filter(x => x.toLowerCase().includes(keyword))
    : data;

  dropdown.innerHTML = "";

  if (!filtered.length && !forceShow) {
    dropdown.classList.add("hidden");
    return;
  }

  // Kalau tidak ada hasil tapi user mengetik, tampilkan pesan
  if (!filtered.length && forceShow) {
    dropdown.classList.add("hidden");
    return;
  }

  filtered.forEach(item => {
    const div = document.createElement("div");
    div.textContent = item;
    div.className = "px-3 py-2 text-sm cursor-pointer hover:bg-purple-100";

    // Pakai mousedown agar tidak konflik dengan blur/click outside
    div.onmousedown = (e) => {
      e.preventDefault();
      input.value = item;
      dropdown.classList.add("hidden");
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };

    dropdown.appendChild(div);
  });

  dropdown.classList.remove("hidden");
}

// Tampilkan semua opsi saat input diklik
function showAllAutocomplete(fieldId) {
  const input = document.getElementById(fieldId);
  if (!input) return;

  // Jangan kosongkan value saat klik (biar user bisa lihat list sambil tetap ada nilai)
  filterAutocomplete(fieldId, true);
}

// Tutup dropdown saat klik di luar wrapper
document.addEventListener("click", (e) => {
  const fields = ["benua", "negara", "unit", "jenisMitra"];
  fields.forEach(fieldId => {
    const wrapper = document.getElementById(`${fieldId}-wrapper`);
    const dropdown = document.getElementById(`${fieldId}-dropdown`);
    if (wrapper && dropdown && !wrapper.contains(e.target)) {
      dropdown.classList.add("hidden");
    }
  });
});
function toggleMitraDropdown(show) {
  const dropdown = document.getElementById("k-no-dropdown");
  if (!dropdown) return;

  if (show) {
    filterMitraDropdown(true); // 🔥 paksa render isi
  } else {
    dropdown.classList.add("hidden");
  }
}

document.addEventListener("click", (e) => {
  if (!document.getElementById("mitra-wrapper")?.contains(e.target)) {
    document.getElementById("k-no-dropdown")?.classList.add("hidden");
  }
});



/* ===============================
   JENIS MITRA SELECT (FORM)
================================ */

// 1️⃣ render select (punyamu)
async function initJenisMitraSelect(selectedValue = "") {
  if (!Array.isArray(window.JENIS_MITRA) || window.JENIS_MITRA.length === 0) {
    if (typeof loadJenisMitra === "function") {
      await loadJenisMitra();
    }
  }

  const data = Array.isArray(window.JENIS_MITRA)
    ? window.JENIS_MITRA.map(x => x.nama).filter(Boolean)
    : [];

  setAutocompleteData("jenisMitra", data);

  const input = document.getElementById("jenisMitra");
  if (input && selectedValue) input.value = selectedValue;
}


// ======= BUKA LINK DOKUMEN ======= //
function openFile(row) {
  const data = KERJASAMA.find((x) => Number(x.row) === Number(row));

  if (!data) {
    alert("Data tidak ditemukan");
    return;
  }

  const fileLink = String(data.linkFile || "").trim();

  if (!fileLink) {
    alert("File tidak tersedia");
    return;
  }

  window.open(fileLink, "_blank", "noopener");
}

//======== AMBIL DATA FAKULTAS / SATKER ========//
async function renderFakultasSelect(selectedValue = "") {
  const input = document.getElementById("unit");
  if (!input) return;

  if (
    (!Array.isArray(FAKULTAS) || FAKULTAS.length === 0) &&
    typeof loadFakultas === "function"
  ) {
    await loadFakultas();
  }

  const data = window.getFakultasData?.() || [];
  setAutocompleteData("unit", data);

  if (selectedValue) input.value = selectedValue;
}

//======== AMBIL DATA JENIS DOKUMEN ========//
function renderJenisDokumenSelect(selectedValue = "") {
  const select = document.getElementById("jenisDokumen");
  if (!select) return;

  const OPTIONS = [
    { value: "MoU (Memorandum of Understanding)", label: "MoU (Memorandum of Understanding)" },
    { value: "MoA (Memorandum of Agreement)", label: "MoA (Memorandum of Agreement)" },
    { value: "IA (Implementation Arrangement)", label: "IA (Implementation Arrangement)" },
  ];

  select.innerHTML = `<option value="">-- Pilih Jenis Dokumen --</option>`;

  let found = false;

  OPTIONS.forEach((o) => {
    const opt = document.createElement("option");
    opt.value = o.value;
    opt.textContent = o.label;

    // cocokkan baik value ATAU label (data lama)
    if (o.value === selectedValue || o.label === selectedValue) {
      opt.selected = true;
      found = true;
    }

    select.appendChild(opt);
  });

  // fallback untuk data lama yg benar-benar beda
  if (selectedValue && !found) {
    const opt = document.createElement("option");
    opt.value = selectedValue;
    opt.textContent = selectedValue;
    opt.selected = true;
    select.appendChild(opt);
  }
}
/* ===============================
   UNTUK TAHUN MULAI & BERAKHIR
=============================== */
const ALWAYS_READONLY_FIELDS = ["status", "tahunMulai", "tahunBerakhir"];

function syncTahunFromTanggal() {
  const tglMulai = document.getElementById("tglMulai");
  const tglBerakhir = document.getElementById("tglBerakhir");
  const tahunMulai = document.getElementById("tahunMulai");
  const tahunBerakhir = document.getElementById("tahunBerakhir");

  if (tglMulai?.value) {
    // ✅ Ambil tahun langsung dari string YYYY-MM-DD
    tahunMulai.value = tglMulai.value.split("-")[0];
  } else {
    tahunMulai.value = "";
  }

  if (tglBerakhir?.value) {
    tahunBerakhir.value = tglBerakhir.value.split("-")[0];
  } else {
    tahunBerakhir.value = "";
  }
}
function toDateInputValue(val) {
  if (!val) return "";
  
  // ✅ Jika sudah format YYYY-MM-DD, kembalikan langsung
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  
  // ✅ Handle format MM/DD/YYYY (dari Google Sheets US format)
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(val)) {
    const [m, d, y] = val.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  
  // ✅ Handle format DD/MM/YYYY (jika diperlukan)
  // Jika Anda pakai format Indonesia, swap m dan d di bawah:
  // const [d, m, y] = val.split("/");
  
  // ✅ Fallback: Date object / timestamp - gunakan LOCAL date components
  const dt = new Date(val);
  if (!isNaN(dt)) {
    // ⚠️ PENTING: Gunakan getFullYear/getMonth/getDate untuk ambil tanggal LOKAL
    const year = dt.getFullYear();
    const month = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  return "";
}
/* ===============================
  STATUS KERJASAMA HITUNG SISA WAKTU
=============================== */
/* ===============================
  STATUS & KETERANGAN KERJASAMA
=============================== */
function hitungSisaWaktu(tglBerakhirVal) {
  if (!tglBerakhirVal) return "";

  // ✅ Parse tanggal tanpa timezone shift: gunakan komponen lokal
  const [y, m, d] = tglBerakhirVal.split("-").map(Number);
  const end = new Date(y, (m || 1) - 1, d || 1); // Month 0-indexed
  const now = new Date();
  
  // ✅ Reset waktu ke midnight untuk perbandingan tanggal yang akurat
  now.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  if (isNaN(end)) return "Tidak Aktif";
  if (end < now) return "Tidak Aktif";

  // Hitung selisih
  let years = end.getFullYear() - now.getFullYear();
  let months = end.getMonth() - now.getMonth();
  let days = end.getDate() - now.getDate();

  if (days < 0) {
    months--;
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  return `${years} Tahun ${months} Bulan ${days} Hari`;
}

function hitungKeterangan(tglBerakhirVal) {
  if (!tglBerakhirVal) return "Aktif";
  
  const [y, m, d] = tglBerakhirVal.split("-").map(Number);
  const end = new Date(y, (m || 1) - 1, d || 1);
  const now = new Date();
  
  now.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  
  if (isNaN(end)) return "Aktif";
  
  return end < now ? "Tidak Aktif" : "Aktif";
}

// 🔥 UPDATE: Sync BOTH status DAN keterangan
function syncStatusKerjasama() {
  const tglBerakhir = document.getElementById("tglBerakhir");
  const status = document.getElementById("status");
  const keterangan = document.getElementById("keterangan");
  
  if (!tglBerakhir) return;

  const statusValue = hitungSisaWaktu(tglBerakhir.value);
  const keteranganValue = hitungKeterangan(tglBerakhir.value);

  // Update Status (sisa waktu)
  if (status) {
    status.value = statusValue;
    console.log("✅ Status di-set:", statusValue); // 🔥 DEBUG
  }
  
  // Update Keterangan (Aktif/Tidak Aktif)
  if (keterangan) {
    keterangan.value = keteranganValue;
    console.log("✅ Keterangan di-set:", keteranganValue); // 🔥 DEBUG
  }
  
  // 🔥 PAKSA TRIGGER CHANGE EVENT
  if (status) {
    status.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (keterangan) {
    keterangan.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

/* ===============================
   SAVE (CREATE & UPDATE)
=============================== */
async function saveKerjasama() {
  const role = getRole();
  
  // 🔥 BLOKIR USER NON-ADMIN
  if (role !== "admin") {
    alert("Anda tidak memiliki izin untuk menyimpan data.");
    return;
  }
  showLoading("Menyimpan data kerjasama...");

  const ei = getEditIndex();
  const isCreate = !ei || ei.value === "";

  const payload = {
    action: isCreate ? "create" : "update",
    sheet: "INPUT KERJASAMA",
    row: isCreate ? undefined : Number(ei.value),
    data: {
      mitra: mitra.value,
      benua: benua.value,
      negara: negara.value,
      mitraTerkait: mitraTerkait.value,
      linkFile: linkFile.value,
      unit: unit.value,
      noSurat: noSurat.value,
      jenisMitra: jenisMitra.value,
      jenisDokumen: jenisDokumen.value,
      tingkat: tingkat.value,
      status: statusEl.value,
      tglMulai: tglMulai.value,
      tglBerakhir: tglBerakhir.value,
      tahunMulai: tahunMulai.value,
      tahunBerakhir: tahunBerakhir.value,
      keterangan: keterangan.value,
    },
  };

  // 🔥 DEBUG: Lihat payload sebelum kirim
  console.log("📤 PAYLOAD YANG DIKIRIM:", JSON.stringify(payload, null, 2));
  console.log("📊 Status value:", status.value);
  console.log("📊 Keterangan value:", keterangan.value);

  try {
    const response = await fetch(API.kerjasama, {
      method: "POST",
      mode: "no-cors",  // ⚠️ INI MASALAHNYA!
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    console.log("✅ Response:", response);
    
    await loadKerjasamaFromSheet();
    closeKerjasamaForm();
  } catch (err) {
    console.error("❌ Save error:", err);
    alert("Gagal menyimpan: " + err.message);
  } finally {
    hideLoading();
  }
}

/* ================================
   BAGIAN DETAIL
================================== */

function setFormReadonly(isReadonly) {
  document
    .querySelectorAll("#kerjasama-form input, #kerjasama-form textarea")
    .forEach((el) => {
      // 🔥 HANYA tahunMulai & tahunBerakhir yang permanent readonly
      if (el.id === "tahunMulai" || el.id === "tahunBerakhir") {
        el.readOnly = true;
        return;
      }

      // Status dan keterangan tetap bisa diisi JS tapi readonly untuk user
      if (el.id === "status" || el.id === "keterangan") {
        el.readOnly = true; // User tidak bisa edit manual
        return;
      }

      el.readOnly = isReadonly;
      el.disabled = isReadonly && el.type === "date";
    });
}

async function openDetailKerjasama(sheetRow) {
  showLoading("Membuka detail kerjasama...");
  const role = getRole(); // 🔥 CEK ROLE

  try {
    IS_ADD_MODE = false; // 🔥 BUKAN TAMBAH
    IS_EDIT_MODE = true; // 🔥 MODE DETAIL / EDIT

    // 🔍 Cari data berdasarkan row
    const idx = KERJASAMA.findIndex((x) => Number(x.row) === Number(sheetRow));
    if (idx === -1) {
      alert("Data tidak ditemukan");
      return;
    }

    const d = KERJASAMA[idx];

    const ei = getEditIndex();
    if (ei) ei.value = d.row;

    // 🔥 1️⃣ LOAD SEMUA DATA AUTOCOMPLETE DULU
    showLoading("Memuat data negara...");
    await loadCountryDropdown(true);   // isi AUTOCOMPLETE_DATA.negara
    
    showLoading("Memuat data benua...");
    loadBenuaDropdown();               // isi AUTOCOMPLETE_DATA.benua
    
    showLoading("Memuat jenis mitra...");
    await initJenisMitraSelect();      // isi AUTOCOMPLETE_DATA.jenisMitra
    
    showLoading("Memuat data fakultas...");
    await renderFakultasSelect();      // isi AUTOCOMPLETE_DATA.unit
    

    // 🔥 2️⃣ BARU SET VALUE DARI DATA
    Object.keys(d).forEach((k) => {
      const el = document.getElementById(k);
      if (!el) return;

      if (el.type === "date") {
        el.value = toDateInputValue(d[k]); // 🔥 FIX format tanggal
      } else {
        el.value = d[k] ?? "";
      }
    });

    // 🔥 3️⃣ SYNC FIELD TURUNAN
    syncTahunFromTanggal();
    syncStatusKerjasama();

    document.getElementById("modal-title").textContent = "Detail Kerjasama";

    // 🔥 FORM SELALU READONLY UNTUK USER
    setFormReadonly(true || role !== "admin");

    // 🔥 HANYA ADMIN LIHAT TOMBOL EDIT
    const btnEdit = document.getElementById("btn-edit");
    if (btnEdit) {
      if (role === "admin") {
        btnEdit.classList.remove("hidden");
      } else {
        btnEdit.classList.add("hidden");
      }
    }
    document.getElementById("btn-save").classList.add("hidden");
    document.getElementById("kerjasama-modal").classList.remove("hidden");
  } catch (err) {
    console.error("Error di openDetailKerjasama:", err);
    alert("Gagal membuka detail: " + err.message);
  } finally {
    hideLoading(); // 🔥 DIJAMIN TUTUP
  }
}

async function switchToEdit() {
  showLoading("Mengaktifkan mode edit...");

  document.getElementById("modal-title").textContent = "Edit Kerjasama";
  setFormReadonly(false);

  // 🔥 SIMPAN NILAI SEBELUM RE-RENDER
  const currentJenisDokumen = document.getElementById("jenisDokumen")?.value || "";

  // 🔥 Tidak perlu passing selectedValue, karena value sudah ada di input
  await initJenisMitraSelect();
  await renderFakultasSelect();
  
  // 🔥 PASS NILAI YANG DISIMPAN KE renderJenisDokumenSelect
  renderJenisDokumenSelect(currentJenisDokumen);

  document.getElementById("btn-edit").classList.add("hidden");
  document.getElementById("btn-save").classList.remove("hidden");

  setTimeout(() => {
    IS_ADD_MITRA_MODE = false;
    filterMitraDropdown(true);
    hideLoading();
  }, 0);
}

/* ===============================
   EDIT
=============================== */
function editKerjasama(i) {
  const d = KERJASAMA[i];
  const ei = getEditIndex();
  if (ei) ei.value = "";

  mitra.value = d.mitra;
  benua.value = d.benua;
  negara.value = d.negara;
  mitraTerkait.value = d.mitraTerkait;
  linkFile.value = d.linkFile;
  unit.value = d.unit;
  noSurat.value = d.noSurat;
  jenisMitra.value = d.jenisMitra;
  jenisDokumen.value = d.jenisDokumen;
  tingkat.value = d.tingkat;
  statusEl.value = d.status;
  tglMulai.value = d.tglMulai;
  tglBerakhir.value = d.tglBerakhir;
  tahunMulai.value = d.tahunMulai;
  tahunBerakhir.value = d.tahunBerakhir;
  keterangan.value = d.keterangan;

  openKerjasamaForm();
}

/* ===============================
   DELETE
=============================== */
async function deleteKerjasama(sheetRow) {
  const role = getRole();
  
  // 🔥 BLOKIR USER NON-ADMIN
  if (role !== "admin") {
    alert("Anda tidak memiliki izin untuk menghapus data.");
    return;
  }
  if (!confirm("Hapus data kerjasama ini?")) return;

  showLoading("Menghapus data...");

  try {
    await fetch(API.kerjasama, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete",
        sheet: "INPUT KERJASAMA",
        row: Number(sheetRow),
      }),
    });

    // JANGAN res.json()
    await loadKerjasamaFromSheet();
  } catch (err) {
    console.error("Delete error:", err);
    alert("Gagal menghapus data: " + err.message);
  } finally {
    hideLoading();
  }
}

function bindKerjasamaForm() {
  // buat global supaya dipakai fungsi lain (edit/save/close)
  window.editIndex = document.getElementById("editIndex");
  window.mitra = document.getElementById("mitra");
  window.benua = document.getElementById("benua");
  window.negara = document.getElementById("negara");
  window.mitraTerkait = document.getElementById("mitraTerkait");
  window.linkFile = document.getElementById("linkFile");
  window.unit = document.getElementById("unit");
  window.noSurat = document.getElementById("noSurat");
  window.jenisMitra = document.getElementById("jenisMitra");
  window.jenisDokumen = document.getElementById("jenisDokumen");
  window.tingkat = document.getElementById("tingkat");
  window.statusEl = document.getElementById("status");
  window.tglMulai = document.getElementById("tglMulai");
  window.tglBerakhir = document.getElementById("tglBerakhir");
  window.tahunMulai = document.getElementById("tahunMulai");
  window.tahunBerakhir = document.getElementById("tahunBerakhir");
  window.keterangan = document.getElementById("keterangan");

  console.log("🔧 Binding form elements...");
  console.log("tglBerakhir element:", tglBerakhir);
  console.log("status element:", status);
  // 🔥 AUTO SYNC TAHUN & STATUS
tglMulai?.addEventListener("change", () => {
  syncTahunFromTanggal();
  syncStatusKerjasama();
});

tglBerakhir?.addEventListener("change", () => {
  syncTahunFromTanggal();
  syncStatusKerjasama(); // 🔥 Ini sekarang update status + keterangan
});

// 🔥 Realtime sync saat user mengetik/milih tanggal
tglBerakhir?.addEventListener("input", () => {
  syncStatusKerjasama();
});
// 🔥 TERAPKAN ROLE SAAT FORM DI-BIND
  const role = getRole();
  
  if (role !== "admin") {
    // Sembunyikan tombol submit/save
    const btnSave = document.getElementById("btn-save");
    if (btnSave) btnSave.classList.add("hidden");
    
    // Nonaktifkan input (opsional, sebagai UX tambahan)
    document.querySelectorAll("#kerjasama-form input, #kerjasama-form textarea")
      .forEach(el => {
        if (!ALWAYS_READONLY_FIELDS.includes(el.id)) {
          el.readOnly = true;
        }
      });
  }
  // 🔥 TAMBAH INI - Event listener untuk search mitra
  mitra?.addEventListener("input", () => {
    if (!IS_ADD_MITRA_MODE && !IS_EDIT_MODE) {
      filterMitraDropdown(false);
    }
  });

  mitra?.addEventListener("focus", () => {
    if (!IS_ADD_MITRA_MODE) {
      filterMitraDropdown(true);
    }
  });

}
// 🔍 Debug helper - panggil di console untuk cek
function debugDate(val, label = "") {
  console.log(`📅 ${label}:`, {
    original: val,
    toDateInputValue: toDateInputValue(val),
    newDate: new Date(val),
    local: new Date(val).toLocaleDateString('id-ID')
  });
}
