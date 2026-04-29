/* =========================================
   SKENSIS - GOOGLE SHEETS INTEGRATION
   ========================================= */

// Konfigurasi - URL CSV dari Google Sheets yang sudah dipublikasikan
const DEFAULT_SHEETS_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSez1i_4xEqZUUfp1_dwSnflwtdF-45AVgXfl7xSvpG0yZAd9DvZHBdMEtF7utL1kIDDYXItmrLZigo/pub?output=csv';

// Data 12 Jurusan Lengkap dengan Deskripsi dan Gambar
// Ganti URL gambar dengan path file gambar Anda
const JURUSAN_LIST = [
  { kode: 'DPIB', nama: 'Desain Permodelan dan Informasi Bangunan', deskripsi: 'Mempelajari cara menggambar, merancang, dan membuat model bangunan menggunakan perangkat lunak desain maupun manual.', gambar: 'jurusan/dpib.jpg' },
  { kode: 'TKP', nama: 'Teknik Konstruksi Perumahan', deskripsi: 'Mempelajari perencanaan, pembangunan, dan perawatan struktur bangunan serta manajemen proyek perumahan.', gambar: 'jurusan/tkp.jpeg' },
  { kode: 'TEIN', nama: 'Teknik Elektronika Industri', deskripsi: 'Mempelajari sistem elektronika, komponen listrik, rangkaian kontrol, serta otomatisasi di bidang industri.', gambar: 'jurusan/tein.jpg' },
  { kode: 'TITL', nama: 'Teknik Instalasi Tenaga Listrik', deskripsi: 'Mempelajari instalasi, perawatan, dan pengoperasian sistem tenaga listrik di rumah, gedung, dan industri.', gambar: 'jurusan/tl.jpg' },
  { kode: 'TPTUP', nama: 'Teknik Pemanasan, Tata Udara, dan Pendinginan', deskripsi: 'Mempelajari sistem pendingin udara (AC), pemanas, serta perawatan dan pemasangan alat refrigerasi.', gambar: 'jurusan/tp.jpg' },
  { kode: 'TPM', nama: 'Teknik Pemesinan', deskripsi: 'Mempelajari teknik pengoperasian mesin perkakas seperti bubut, frais, dan CNC untuk pembuatan komponen logam.', gambar: 'jurusan/tpm.jpg' },
  { kode: 'TKR', nama: 'Teknik Kendaraan Ringan', deskripsi: 'Mempelajari sistem mesin, kelistrikan, dan perawatan kendaraan roda empat.', gambar: 'jurusan/tkr.jpg' },
  { kode: 'TSM', nama: 'Teknik Sepeda Motor', deskripsi: 'Mempelajari mesin, sistem kelistrikan, dan perawatan sepeda motor agar berfungsi dengan baik.', gambar: 'jurusan/tsm.jpg' },
  { kode: 'RPL', nama: 'Rekayasa Perangkat Lunak', deskripsi: 'Mempelajari pembuatan aplikasi, pengembangan website, pemrograman, dan pengelolaan basis data.', gambar: 'jurusan/rpl.jpg' },
  { kode: 'TKJ', nama: 'Teknik Komputer dan Jaringan', deskripsi: 'Mempelajari perakitan komputer, instalasi jaringan, konfigurasi server, serta pengelolaan sistem jaringan.', gambar: 'jurusan/tkj.jpg' },
  { kode: 'DKV', nama: 'Desain Komunikasi Visual', deskripsi: 'Mempelajari cara mengolah ide dan pesan menjadi karya visual seperti desain grafis, ilustrasi, fotografi, animasi, serta media publikasi digital dan cetak.', gambar: 'jurusan/dkv.jpeg' },
  { kode: 'PRF', nama: 'Produksi Film', deskripsi: 'Mempelajari proses pembuatan film mulai dari penulisan naskah, pengambilan gambar, hingga penyuntingan video.', gambar: 'jurusan/prf.jpg' }
];

// Global variables
let appData = null;
let overviewCharts = {};
let modalCharts = {};

// Color palettes
const PALETTE_PRIMARY = [
  '#33658A', '#5b8fb5', '#7db3d8', '#a8cfe0', '#cce3ed',
  '#f0a500', '#f7c948', '#fce999', '#e8a735', '#d98f2b'
];

/* =========================================
   LOAD DATA FROM GOOGLE SHEETS (CSV)
   ========================================= */

async function loadDataFromCSV(url) {
  try {
    showToast('⏳ Memuat data dari Google Sheets...');
    
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    
    const csvText = await response.text();
    console.log('CSV loaded, length:', csvText.length);
    
    const rows = parseCSV(csvText);
    console.log('Parsed rows:', rows.length);
    
    if (rows.length === 0) {
      throw new Error('Tidak ada data dalam CSV');
    }
    
    const transformedData = transformToAppFormat(rows);
    console.log('Transformed data:', transformedData);
    
    showToast(`✅ Berhasil memuat ${transformedData.metadata.total_responden} responden`, 'success');
    
    return transformedData;
    
  } catch (err) {
    console.error('Error loading CSV:', err);
    showToast(`❌ Gagal memuat data: ${err.message}`, 'error');
    throw err;
  }
}

function parseCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length === 0) return [];
  
  const headers = parseCSVLine(lines[0]);
  console.log('Headers:', headers);
  
  const result = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '') continue;
    
    const values = parseCSVLine(lines[i]);
    const row = {};
    
    headers.forEach((header, idx) => {
      row[header] = values[idx] ? values[idx].trim() : '';
    });
    
    result.push(row);
  }
  
  return result;
}

function parseCSVLine(line) {
  const result = [];
  let inQuotes = false;
  let currentValue = '';
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(currentValue);
      currentValue = '';
    } else {
      currentValue += char;
    }
  }
  result.push(currentValue);
  
  return result;
}

function transformToAppFormat(rows) {
  const sampleRow = rows[0];
  const availableHeaders = Object.keys(sampleRow);
  console.log('Available headers:', availableHeaders);
  
  const findColumn = (possibleNames) => {
    for (const name of possibleNames) {
      const found = availableHeaders.find(h => 
        h.toLowerCase().includes(name.toLowerCase())
      );
      if (found) return found;
    }
    return null;
  };
  
  const COL_JURUSAN = findColumn(['jurusan', 'kelas', 'program']) || availableHeaders[2] || 'Jurusan';
  const COL_HOBI = findColumn(['hobi', 'hobby']) || availableHeaders[3] || 'Hobi';
  const COL_MINAT = findColumn(['minat', 'bidang minat', 'bidang']) || availableHeaders[4] || 'Bidang Minat';
  const COL_RENCANA = findColumn(['rencana', 'rencana lulus', 'setelah lulus']) || availableHeaders[5] || 'Rencana Lulus';
  
  console.log('Column mapping:', { COL_JURUSAN, COL_HOBI, COL_MINAT, COL_RENCANA });
  
  // Inisialisasi semua jurusan dengan data 0
  const jurusanMap = new Map();
  
  JURUSAN_LIST.forEach(jurusan => {
    jurusanMap.set(jurusan.kode, {
      hobi: new Map(),
      minat: new Map(),
      rencana: new Map(),
      total: 0
    });
  });
  
  const allHobi = new Map();
  const allMinat = new Map();
  const allRencana = new Map();
  
  let validRows = 0;
  
  rows.forEach(row => {
    let jurusan = row[COL_JURUSAN] || '';
    
    const matchedJurusan = JURUSAN_LIST.find(j => 
      jurusan.toUpperCase().includes(j.kode) || 
      j.kode.toUpperCase().includes(jurusan.toUpperCase())
    );
    
    if (matchedJurusan) {
      jurusan = matchedJurusan.kode;
    } else if (jurusan) {
      return;
    } else {
      jurusan = '';
    }
    
    if (!jurusan) return;
    
    const hobi = row[COL_HOBI] || 'Tidak diketahui';
    const minat = row[COL_MINAT] || 'Tidak diketahui';
    const rencana = row[COL_RENCANA] || 'Tidak diketahui';
    
    validRows++;
    
    const jurData = jurusanMap.get(jurusan);
    if (jurData) {
      jurData.total++;
      jurData.hobi.set(hobi, (jurData.hobi.get(hobi) || 0) + 1);
      jurData.minat.set(minat, (jurData.minat.get(minat) || 0) + 1);
      jurData.rencana.set(rencana, (jurData.rencana.get(rencana) || 0) + 1);
    }
    
    allHobi.set(hobi, (allHobi.get(hobi) || 0) + 1);
    allMinat.set(minat, (allMinat.get(minat) || 0) + 1);
    allRencana.set(rencana, (allRencana.get(rencana) || 0) + 1);
  });
  
  console.log('Valid rows:', validRows);
  
  const jurusanList = [];
  
  for (const jurusanInfo of JURUSAN_LIST) {
    const data = jurusanMap.get(jurusanInfo.kode);
    const totalSiswa = data ? data.total : 0;
    
    // Konversi hobi ke persentase
    const hobiItems = data ? Array.from(data.hobi.entries()).map(([label, value]) => ({ 
      label, 
      value: totalSiswa > 0 ? (value / totalSiswa) * 100 : 0,
      rawCount: value 
    })) : [];
    
    // Konversi minat ke persentase
    const minatItems = data ? Array.from(data.minat.entries()).map(([label, value]) => ({ 
      label, 
      value: totalSiswa > 0 ? (value / totalSiswa) * 100 : 0,
      rawCount: value 
    })) : [];
    
    // Konversi rencana ke persentase
    const rencanaItems = data ? Array.from(data.rencana.entries()).map(([label, value]) => ({ 
      label, 
      value: totalSiswa > 0 ? (value / totalSiswa) * 100 : 0,
      rawCount: value 
    })) : [];
    
    jurusanList.push({
      kode: jurusanInfo.kode,
      nama: jurusanInfo.nama,
      deskripsi: jurusanInfo.deskripsi,
      gambar: jurusanInfo.gambar,
      warna: JURUSAN_LIST.findIndex(j => j.kode === jurusanInfo.kode) % 2 === 0 ? '#33658A' : '#f0a500',
      total: totalSiswa,
      hobi: hobiItems.sort((a, b) => b.value - a.value).slice(0, 5),
      minat: minatItems.sort((a, b) => b.value - a.value).slice(0, 5),
      rencana: rencanaItems.sort((a, b) => b.value - a.value).slice(0, 5)
    });
  }
  
  const totalGlobal = validRows;
  const rencanaGlobal = Array.from(allRencana.entries()).map(([label, value]) => ({ 
    label, 
    value: totalGlobal > 0 ? (value / totalGlobal) * 100 : 0,
    rawCount: value 
  })).sort((a, b) => b.value - a.value);
  
  return {
    overview: {
      hobi_terpopuler: Array.from(allHobi.entries())
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      bidang_diminati: Array.from(allMinat.entries())
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      rencana_lulus: rencanaGlobal
    },
    jurusan: jurusanList,
    metadata: {
      total_responden: validRows,
      total_jurusan: 12
    }
  };
}

/* =========================================
   INIT & RENDER FUNCTIONS
   ========================================= */

async function init() {
  try {
    appData = await loadDataFromCSV(DEFAULT_SHEETS_URL);
    
    if (!appData) {
      throw new Error('Data tidak valid atau kosong');
    }
    
    renderAll();
    
  } catch (err) {
    console.error('Init error:', err);
    showToast('Gagal memuat data. Menampilkan data kosong.', 'error');
    
    appData = createEmptyData();
    renderAll();
  }
}

function createEmptyData() {
  const jurusanList = JURUSAN_LIST.map((j, idx) => ({
    kode: j.kode,
    nama: j.nama,
    deskripsi: j.deskripsi,
    gambar: j.gambar,
    warna: idx % 2 === 0 ? '#33658A' : '#f0a500',
    total: 0,
    hobi: [],
    minat: [],
    rencana: []
  }));
  
  return {
    overview: {
      hobi_terpopuler: [],
      bidang_diminati: [],
      rencana_lulus: []
    },
    jurusan: jurusanList,
    metadata: {
      total_responden: 0,
      total_jurusan: 12
    }
  };
}

function renderAll() {
  if (!appData) return;
  
  updateHeroStats();
  renderOverviewCharts();
  renderJurusanGrid();
  observeFadeUps();
}

function updateHeroStats() {
  const total = appData.metadata.total_responden;
  document.getElementById('stat-responden').textContent = total;
  document.getElementById('total-responden').textContent = `${total} Responden`;
  document.getElementById('stat-jurusan').textContent = '12';
}

function renderOverviewCharts() {
  const ov = appData.overview;
  
  Object.values(overviewCharts).forEach(chart => chart && chart.destroy());
  overviewCharts = {};
  
  if (ov.hobi_terpopuler && ov.hobi_terpopuler.length > 0) {
    overviewCharts.hobi = makeDonut('chartHobiOverview', ov.hobi_terpopuler);
  } else {
    overviewCharts.hobi = makeEmptyDonut('chartHobiOverview', 'Belum ada data hobi');
  }
  
  if (ov.bidang_diminati && ov.bidang_diminati.length > 0) {
    overviewCharts.minat = makeDonut('chartMinatOverview', ov.bidang_diminati);
  } else {
    overviewCharts.minat = makeEmptyDonut('chartMinatOverview', 'Belum ada data minat');
  }
  
  if (ov.rencana_lulus && ov.rencana_lulus.length > 0) {
    overviewCharts.rencana = makePercentBar('chartRencanaOverview', ov.rencana_lulus);
  } else {
    overviewCharts.rencana = makeEmptyBar('chartRencanaOverview', 'Belum ada data rencana');
  }
}

function makeDonut(id, items) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  
  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: items.map(i => i.label),
      datasets: [{
        data: items.map(i => i.value),
        backgroundColor: PALETTE_PRIMARY,
        borderWidth: 2,
        borderColor: '#fff',
        hoverBorderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            boxWidth: 10,
            padding: 12,
            font: { size: 11, weight: '500' }
          }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.raw} siswa`
          }
        }
      }
    }
  });
}

function makeEmptyDonut(id, message) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  
  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [message],
      datasets: [{
        data: [1],
        backgroundColor: ['#e2e8f0'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { position: 'right' },
        tooltip: { enabled: false }
      }
    }
  });
}

function makePercentBar(id, items) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: items.map(i => i.label),
      datasets: [{
        data: items.map(i => i.value),
        backgroundColor: items.map((_, idx) => PALETTE_PRIMARY[idx % PALETTE_PRIMARY.length]),
        borderRadius: 6,
        borderSkipped: false,
        barThickness: 28,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.raw.toFixed(1)}% (${items[ctx.dataIndex].rawCount || 0} siswa)`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Persentase (%)',
            font: { size: 10 }
          },
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: { 
            font: { size: 10 },
            callback: (val) => val + '%'
          }
        },
        y: {
          grid: { display: false },
          ticks: {
            font: { size: 11 },
            color: '#1A2332'
          }
        }
      }
    }
  });
}

function makeEmptyBar(id, message) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: [message],
      datasets: [{
        data: [0],
        backgroundColor: ['#e2e8f0'],
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }
      }
    }
  });
}

function renderJurusanGrid() {
  const grid = document.getElementById('jurusanGrid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  appData.jurusan.forEach((j, i) => {
    const card = document.createElement('div');
    card.className = `jurusan-card fade-up fade-up-d${(i % 5) + 1}`;
    card.style.setProperty('--card-color', j.warna);
    
    const gambarSrc = j.gambar && j.gambar !== '' ? j.gambar : 'https://placehold.co/400x300/33658A/white?text=' + j.kode;
    
    card.innerHTML = `
      <img class="jurusan-image" src="${gambarSrc}" alt="${j.kode}" loading="lazy" onerror="this.src='https://placehold.co/400x300/33658A/white?text=${j.kode}'">
      <div class="jurusan-overlay"></div>
      <div class="jurusan-content">
        <div class="jurusan-kode">${j.kode}</div>
        <div class="jurusan-nama">${j.nama.length > 40 ? j.nama.substring(0, 37) + '...' : j.nama}</div>
        <div class="jurusan-stats">${j.total} Siswa</div>
        <div class="jurusan-arrow">Lihat Detail →</div>
      </div>
    `;
    card.addEventListener('click', () => openModal(j));
    grid.appendChild(card);
  });
}

function makePercentBarModal(id, items) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  
  if (!items || items.length === 0) {
    return makeEmptyBar(id, 'Belum ada data');
  }
  
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: items.map(i => i.label),
      datasets: [{
        data: items.map(i => i.value),
        backgroundColor: items.map((_, idx) => PALETTE_PRIMARY[idx % PALETTE_PRIMARY.length]),
        borderRadius: 6,
        borderSkipped: false,
        barThickness: 16,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.raw.toFixed(1)}% (${items[ctx.dataIndex].rawCount || 0} siswa)`
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Persentase (%)',
            font: { size: 9 }
          },
          ticks: { 
            font: { size: 9 },
            callback: (val) => val + '%'
          }
        },
        y: {
          grid: { display: false },
          ticks: {
            font: { size: 9 },
            color: '#1A2332'
          }
        }
      }
    }
  });
}

function openModal(jurusan) {
  Object.values(modalCharts).forEach(c => c && c.destroy());
  modalCharts = {};
  
  const icon = document.getElementById('modalIcon');
  icon.textContent = jurusan.kode.charAt(0);
  icon.style.background = jurusan.warna + '20';
  
  document.getElementById('modalTitle').textContent = jurusan.kode;
  document.getElementById('modalSubtitle').textContent = `${jurusan.nama} • ${jurusan.total} siswa`;
  
  const overlay = document.getElementById('modalOverlay');
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
  
  setTimeout(() => {
    if (jurusan.hobi && jurusan.hobi.length > 0) {
      modalCharts.hobi = makePercentBarModal('modalChartHobi', jurusan.hobi);
    } else {
      modalCharts.hobi = makeEmptyBar('modalChartHobi', 'Belum ada data hobi');
    }
    
    if (jurusan.minat && jurusan.minat.length > 0) {
      modalCharts.minat = makePercentBarModal('modalChartMinat', jurusan.minat);
    } else {
      modalCharts.minat = makeEmptyBar('modalChartMinat', 'Belum ada data minat');
    }
    
    if (jurusan.rencana && jurusan.rencana.length > 0) {
      modalCharts.rencana = makePercentBarModal('modalChartRencana', jurusan.rencana);
    } else {
      modalCharts.rencana = makeEmptyBar('modalChartRencana', 'Belum ada data rencana');
    }
  }, 80);
}

function closeModal(event) {
  if (event && event.target !== document.getElementById('modalOverlay')) {
    if (event && !event.target.classList?.contains('modal-close')) return;
  }
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }
  
  const sections = ['hero', 'dashboard', 'jurusan'];
  let current = '';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 90) current = id;
  });
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    a.classList.toggle('active', href === `#${current}`);
  });
});

function observeFadeUps() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.animationPlayState = 'running';
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  
  document.querySelectorAll('.fade-up').forEach(el => {
    el.style.animationPlayState = 'paused';
    io.observe(el);
  });
}

let toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast${type ? ' ' + type : ''} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

// Start the app
document.addEventListener('DOMContentLoaded', init);