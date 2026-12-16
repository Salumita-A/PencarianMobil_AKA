// ============================================================
// Urutkan mobil berdasarkan tahun produksi
// Shell Sort (iteratif) vs Merge Sort (rekursif) - dengan Strategy Pattern
// ============================================================

var dataAsli = [];   // semua data dari csv
var dataUji = [];    // data sebanyak n sesuai skenario (belum urut)
var dataHasil = [];  // hasil urutan
var records = [];    // catatan untuk tabel dan grafik (akumulatif dari semua tes)
var jumlahBanding = 0; // penghitung perbandingan
var dataTampil = []; // data yang sedang tampil di papan (untuk popup)
var kTerakhir = 20;  // K yang terakhir dipakai (untuk judul tabel)

// ---------- Grafik ----------
Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
Chart.defaults.color = '#526B5E';

var pluginLabel = {
  id: 'labelAkhir',
  afterDatasetsDraw: function (chart) {
    var c = chart.ctx;
    var nama = ['Shell', 'Merge'];
    var d0 = chart.data.datasets[0].data;
    var d1 = chart.data.datasets[1].data;
    var y0 = d0.length > 0 ? d0[d0.length - 1].y : null;
    var y1 = d1.length > 0 ? d1[d1.length - 1].y : null;

    for (var d = 0; d < 2; d++) {
      var data = chart.data.datasets[d].data;
      if (data.length == 0) continue;
      var titik = chart.getDatasetMeta(d).data[data.length - 1];
      var teks = nama[d] + ' · ' + data[data.length - 1].y.toFixed(4);

      var diAtas = true;
      if (y0 !== null && y1 !== null) {
        diAtas = (d == 0) ? (y0 >= y1) : (y1 > y0);
      }

      c.save();
      if (d == 0) {
        c.setLineDash([2, 3]);
        c.strokeStyle = '#9CC4B0';
        c.beginPath();
        c.moveTo(titik.x, titik.y);
        c.lineTo(titik.x, chart.chartArea.bottom);
        c.stroke();
        c.setLineDash([]);
      }
      c.font = '600 11px "JetBrains Mono", monospace';
      c.fillStyle = '#102A1E';
      c.textAlign = 'right';
      c.fillText(teks, titik.x - 12, diAtas ? titik.y - 12 : titik.y + 18);
      c.restore();
    }
  }
};

var ctx = document.getElementById('perfChart').getContext('2d');
var grafik = new Chart(ctx, {
  type: 'line',
  data: {
    datasets: [
      { label: 'Iterative (Shell Sort)', borderColor: '#15803D', backgroundColor: '#15803D',
        pointStyle: 'circle', pointRadius: 6, borderWidth: 2, data: [] },
      { label: 'Recursive (Merge Sort)', borderColor: '#10B981', backgroundColor: '#10B981',
        pointStyle: 'rectRot', pointRadius: 7, borderWidth: 2, data: [] },
      { label: 'Prediksi O(n log n)', borderColor: '#6B8E7B', borderDash: [6, 4],
        pointRadius: 0, borderWidth: 1.5, data: [] }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { right: 20, top: 24 } },
    plugins: { legend: { display: false } },
    scales: {
      x: { type: 'linear', min: 0, grid: { display: false }, title: { display: true, text: 'Input Size (n)', color: '#102A1E', font: { weight: '600' } } },
      y: { beginAtZero: true, grid: { color: '#E1EFE8' }, title: { display: true, text: 'Average Execution Time (ms)', color: '#102A1E', font: { weight: '600' } } }
    }
  },
  plugins: [pluginLabel]
});

// ---------- Kotak status & pesan error ----------
function setStatus(teks, tipe) {
  var kotak = document.getElementById('statusBar');
  kotak.textContent = teks;
  kotak.className = 'status-box' + (tipe === true || tipe === 'ok' ? ' ok' : (tipe === 'err' ? ' err' : ''));
}

function sembunyiError() {
  var banner = document.getElementById('panelError');
  banner.textContent = '';
  banner.className = 'panel-error';
}

function tampilError(pesan) {
  var banner = document.getElementById('panelError');
  banner.textContent = '✕ ERROR: ' + pesan;
  banner.className = 'panel-error tampil';
  setStatus('ERROR: ' + pesan, 'err');
  alert('Error: ' + pesan);
}

// ---------- Validasi angka input (0 dan minus selalu ditolak) ----------
function ambilInputValid(idInput, namaField, maks) {
  var nilaiMentah = document.getElementById(idInput).value.trim();
  var angka = Number(nilaiMentah);

  if (nilaiMentah === '' || isNaN(angka) || !Number.isInteger(angka)) {
    tampilError(namaField + ' harus berupa bilangan bulat!');
    return null;
  }
  if (angka < 0) {
    tampilError(namaField + ' tidak boleh bernilai minus (' + angka + ')!');
    return null;
  }
  if (angka === 0) {
    tampilError(namaField + ' tidak boleh 0! Minimal bernilai 1.');
    return null;
  }
  if (maks !== undefined && angka > maks) {
    tampilError(namaField + ' terlalu besar! Maksimal ' + maks.toLocaleString('id-ID') + '.');
    return null;
  }
  sembunyiError();
  return angka;
}

function validasiKDanTitik() {
  if (ambilInputValid('kLoop', 'K (Loop)', 10000) === null) return false;
  var maksTitik = dataAsli.length > 0 ? dataAsli.length : 1000;
  if (ambilInputValid('jumlahTitik', 'Jumlah Titik', maksTitik) === null) return false;
  return true;
}

// ============================================================
// ALGORITMA 1: SHELL SORT (ITERATIF)
// ============================================================
function shellSort(arr) {
  var n = arr.length;
  for (var gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    for (var i = gap; i < n; i++) {
      var temp = arr[i];
      var j = i;
      while (j >= gap) {
        jumlahBanding++;
        if (arr[j - gap].year > temp.year) {
          arr[j] = arr[j - gap];
          j = j - gap;
        } else {
          break;
        }
      }
      arr[j] = temp;
    }
  }
}

// ============================================================
// ALGORITMA 2: MERGE SORT (REKURSIF)
// ============================================================
function gabung(arr, kiri, tengah, kanan) {
  var temp = [];
  var i = kiri;
  var j = tengah + 1;

  while (i <= tengah && j <= kanan) {
    jumlahBanding++;
    if (arr[i].year <= arr[j].year) {
      temp.push(arr[i]);
      i++;
    } else {
      temp.push(arr[j]);
      j++;
    }
  }
  while (i <= tengah) { temp.push(arr[i]); i++; }
  while (j <= kanan) { temp.push(arr[j]); j++; }

  for (var k = 0; k < temp.length; k++) {
    arr[kiri + k] = temp[k];
  }
}

function mergeSortRekursif(arr, kiri, kanan) {
  if (kiri >= kanan) return;
  var tengah = Math.floor((kiri + kanan) / 2);
  mergeSortRekursif(arr, kiri, tengah);
  mergeSortRekursif(arr, tengah + 1, kanan);
  gabung(arr, kiri, tengah, kanan);
}

// ============================================================
// STRATEGY PATTERN
// ============================================================
var strategi = {
  shell: {
    nama: 'Shell Sort (iteratif)',
    urutkan: function (arr) {
      jumlahBanding = 0;
      shellSort(arr);
      return jumlahBanding;
    }
  },
  merge: {
    nama: 'Merge Sort (rekursif)',
    urutkan: function (arr) {
      jumlahBanding = 0;
      mergeSortRekursif(arr, 0, arr.length - 1);
      return jumlahBanding;
    }
  }
};

// ---------- Baca file csv ----------
function bacaFile(event) {
  var file = event.target.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function (e) {
    var baris = e.target.result.split('\n');
    dataAsli = [];

    for (var i = 1; i < baris.length; i++) {
      var kolom = baris[i].trim().split(',');
      if (kolom.length < 8) continue;

      var year = Number(kolom[1]);
      var price = Number(kolom[2]);
      var km = Number(kolom[3]);

      if (year < 0 || price < 0 || km < 0) {
        dataAsli = [];
        tampilError('Dataset mengandung nilai minus pada baris ke-' + (i + 1) + '!');
        return;
      }

      dataAsli.push({
        name: kolom[0],
        year: year,
        price: price,
        km: km,
        fuel: kolom[4],
        seller: kolom[5],
        transmission: kolom[6],
        owner: kolom[7]
      });
    }

    if (dataAsli.length == 0) {
      tampilError('File tidak sesuai format dataset!');
      return;
    }
    sembunyiError();
    document.getElementById('datasetInfo').innerHTML =
      'Dataset: <b>' + file.name + '</b> (' + dataAsli.length.toLocaleString('id-ID') + ' unit)';
    document.getElementById('inputSize').max = dataAsli.length;
    siapkanData();
    setStatus('Berhasil memuat ' + dataAsli.length + ' data mobil.', false);
  };
  reader.readAsText(file);
}

// ---------- Siapkan data uji ----------
function buatData(n, kasus) {
  var hasil = [];
  var salinan = dataAsli.slice();
  for (var i = 0; i < n; i++) {
    var r = i + Math.floor(Math.random() * (salinan.length - i));
    var t = salinan[i];
    salinan[i] = salinan[r];
    salinan[r] = t;
    hasil.push(salinan[i]);
  }

  if (kasus == 'best' || kasus == 'worst') {
    mergeSortRekursif(hasil, 0, hasil.length - 1);
  }

  if (kasus == 'worst') {
    var pola = [];
    var kecil = 0;
    var besar = Math.floor(n / 2);
    for (var i = 0; i < n; i++) {
      if (i % 2 == 1) {
        pola.push(hasil[kecil]);
        kecil++;
      } else {
        pola.push(hasil[besar]);
        besar++;
      }
    }
    hasil = pola;
  }
  return hasil;
}

function siapkanData() {
  // Validasi Input Size terlebih dahulu bahkan sebelum dataset di-upload
  var maks = dataAsli.length > 0 ? dataAsli.length : undefined;
  var n = ambilInputValid('inputSize', 'Input Size', maks);
  if (n === null) return false;

  if (dataAsli.length == 0) {
    tampilError('Upload dataset (.csv) terlebih dahulu!');
    return false;
  }

  dataUji = buatData(n, document.getElementById('pilihKasus').value);
  dataHasil = [];
  tampilGrid(dataUji, 'Data sebelum diurutkan');
  tampilDaftarKosong();
  updateTabelDanGrafik();
  setStatus('Visualisasi siap untuk Input Size = ' + n + '.', false);
  return true;
}

// ---------- Ukur waktu ----------
function ukur(algo, data, k) {
  var salinan = [];
  for (var i = 0; i < k; i++) salinan.push(data.slice());

  var banding = 0;
  var mulai = performance.now();
  for (var i = 0; i < k; i++) {
    banding = algo.urutkan(salinan[i]);
  }
  var selesai = performance.now();

  return { waktu: (selesai - mulai) / k, banding: banding, hasil: salinan[0] };
}

function cekUrut(arr) {
  for (var i = 1; i < arr.length; i++) {
    if (arr[i - 1].year > arr[i].year) return false;
  }
  return true;
}

function simpanRecord(n, kasus, kunci, waktu, banding) {
  var baris = null;
  for (var i = 0; i < records.length; i++) {
    if (records[i].n == n && records[i].kasus == kasus) baris = records[i];
  }
  if (baris == null) {
    baris = { n: n, kasus: kasus, shellT: null, shellB: null, mergeT: null, mergeB: null };
    records.push(baris);
  }
  if (kunci == 'shell') { baris.shellT = waktu; baris.shellB = banding; }
  else { baris.mergeT = waktu; baris.mergeB = banding; }
}

// ---------- Run Iterative / Run Recursive (akumulatif sesuai tes yang dicoba) ----------
function jalankan(kunci) {
  var maks = dataAsli.length > 0 ? dataAsli.length : undefined;
  var nInput = ambilInputValid('inputSize', 'Input Size', maks);
  if (nInput === null) return;

  var k = ambilInputValid('kLoop', 'K (Loop)', 10000);
  if (k === null) return;

  if (dataAsli.length == 0) { tampilError('Upload dataset (.csv) terlebih dahulu!'); return; }

  if (dataUji.length !== nInput) {
    if (!siapkanData()) return;
  }

  var kasus = document.getElementById('pilihKasus').value;
  var n = dataUji.length;

  var algo = strategi[kunci];
  ukur(algo, dataUji, 3);
  var r = ukur(algo, dataUji, k);

  dataHasil = r.hasil;
  simpanRecord(n, kasus, kunci, r.waktu, r.banding);
  tampilGrid(dataHasil, 'Data setelah diurutkan (tahun naik)');
  tampilDaftar();
  kTerakhir = k;
  setStatus((kunci == 'shell' ? 'Iterative' : 'Recursive') + ' | Input Size: ' + n + ', K: ' + k +
    ', Kasus: ' + kasus + ', Steps: ' + r.banding + ', Avg Time: ' + r.waktu.toFixed(4) + ' ms | ' +
    (cekUrut(dataHasil) ? 'Terurut dengan benar' : 'GAGAL terurut!'), cekUrut(dataHasil) ? 'ok' : 'err');
  updateTabelDanGrafik();
}

// ---------- Uji Otomatis (sesuai input Jumlah Titik) ----------
function ujiOtomatis() {
  var k = ambilInputValid('kLoop', 'K (Loop)', 10000);
  if (k === null) return;

  var maksTitik = dataAsli.length > 0 ? dataAsli.length : 1000;
  var jumlahTitik = ambilInputValid('jumlahTitik', 'Jumlah Titik', maksTitik);
  if (jumlahTitik === null) return;

  if (dataAsli.length == 0) { tampilError('Upload dataset (.csv) terlebih dahulu!'); return; }

  var kasus = document.getElementById('pilihKasus').value;

  // Bangun daftar ukuran sebanyak Jumlah Titik
  var ukuran = [];
  if (jumlahTitik === 1) {
    var nSatu = ambilInputValid('inputSize', 'Input Size', dataAsli.length);
    if (nSatu === null) return;
    ukuran.push(nSatu);
  } else {
    var minN = Math.min(100, dataAsli.length);
    var maxN = dataAsli.length;
    if (minN === maxN) minN = 1;
    for (var i = 0; i < jumlahTitik; i++) {
      var val = Math.round(minN + (i * (maxN - minN)) / (jumlahTitik - 1));
      if (ukuran.indexOf(val) === -1) ukuran.push(val);
    }
  }

  var dataTerakhir = null;
  var hasilTerakhir = null;
  for (var i = 0; i < ukuran.length; i++) {
    var data = buatData(ukuran[i], kasus);
    dataTerakhir = data;
    for (var kunci in strategi) {
      ukur(strategi[kunci], data, 3);
      var r = ukur(strategi[kunci], data, k);
      simpanRecord(ukuran[i], kasus, kunci, r.waktu, r.banding);
      if (kunci == 'merge') hasilTerakhir = r.hasil;
    }
  }

  document.getElementById('inputSize').value = ukuran[ukuran.length - 1];
  dataUji = dataTerakhir;
  dataHasil = hasilTerakhir;
  tampilGrid(dataHasil, 'Data setelah diurutkan (tahun naik)');
  tampilDaftar();

  kTerakhir = k;
  setStatus('Uji otomatis selesai untuk kasus ' + kasus + ' (' + ukuran.length + ' titik: ' + ukuran.join(', ') + ').', 'ok');
  updateTabelDanGrafik();
  document.getElementById('kartuGrafik').scrollIntoView({ behavior: 'smooth' });
}

// ---------- Warna kotak ----------
var warnaTahun = ['#133C29', '#1F6E48', '#7CC9A1', '#E2F3EA'];

function hexKeRgb(hex) {
  return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)];
}

function warnaDariRasio(rasio) {
  var posisi = rasio * (warnaTahun.length - 1);
  var i = Math.floor(posisi);
  if (i > warnaTahun.length - 2) i = warnaTahun.length - 2;
  var t = posisi - i;
  var a = hexKeRgb(warnaTahun[i]);
  var b = hexKeRgb(warnaTahun[i + 1]);
  var r = Math.round(a[0] + (b[0] - a[0]) * t);
  var g = Math.round(a[1] + (b[1] - a[1]) * t);
  var bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

// ---------- Papan tahun ----------
function tampilGrid(arr, label) {
  dataTampil = arr;
  var grid = document.getElementById('carGrid');
  grid.innerHTML = '';
  var batas = arr.length;
  if (batas > 100) batas = 100;

  var tahunMin = 9999;
  var tahunMax = 0;
  for (var i = 0; i < arr.length; i++) {
    if (arr[i].year < tahunMin) tahunMin = arr[i].year;
    if (arr[i].year > tahunMax) tahunMax = arr[i].year;
  }

  for (var i = 0; i < batas; i++) {
    var div = document.createElement('div');
    div.className = 'car-tile';
    div.setAttribute('data-idx', i);

    var rasio = 1;
    if (tahunMax != tahunMin) rasio = (arr[i].year - tahunMin) / (tahunMax - tahunMin);
    div.style.background = warnaDariRasio(rasio);
    div.style.color = rasio > 0.55 ? '#102A1E' : '#FFFFFF';

    var teks = '<b>' + arr[i].year + '</b>';
    if (arr[i].fuel == 'Diesel') teks += '<i class="penanda diesel"></i>';
    if (arr[i].transmission == 'Automatic') teks += '<i class="penanda matic"></i>';
    div.innerHTML = teks;
    grid.appendChild(div);
  }
  document.getElementById('gridLabel').textContent = label;
  document.getElementById('countBadge').textContent =
    arr.length > 100 ? '100 pertama dari ' + arr.length.toLocaleString('id-ID') + ' unit' : arr.length + ' unit';
}

// ---------- Popup rincian mobil ----------
var idxPopup = -1;

function gerakPopup(e) {
  var popup = document.getElementById('popup');
  var tile = e.target.closest('.car-tile');
  if (!tile) { popup.style.display = 'none'; idxPopup = -1; return; }

  var idx = Number(tile.getAttribute('data-idx'));
  if (idx != idxPopup) {
    idxPopup = idx;
    var car = dataTampil[idx];

    var sama = 0;
    for (var i = 0; i < dataTampil.length; i++) {
      if (dataTampil[i].year == car.year) sama++;
    }

    popup.innerHTML =
      '<div class="popup-title">' + car.name + '</div>' +
      '<div class="popup-year">Tahun ' + car.year + '</div>' +
      '<div class="popup-row"><span>Harga</span><span>' + car.price.toLocaleString('id-ID') + '</span></div>' +
      '<div class="popup-row"><span>Jarak tempuh</span><span>' + car.km.toLocaleString('id-ID') + ' km</span></div>' +
      '<div class="popup-row"><span>BBM</span><span>' + car.fuel + '</span></div>' +
      '<div class="popup-row"><span>Transmisi</span><span>' + car.transmission + '</span></div>' +
      '<div class="popup-row"><span>Penjual</span><span>' + car.seller + '</span></div>' +
      '<div class="popup-row"><span>Pemilik</span><span>' + car.owner + '</span></div>' +
      '<div class="popup-foot">' + sama + ' mobil bertahun ' + car.year + ' di data ini</div>';
  }
  popup.style.display = 'block';

  var x = e.clientX + 16;
  var y = e.clientY + 16;
  if (x + popup.offsetWidth > window.innerWidth) x = e.clientX - popup.offsetWidth - 16;
  if (y + popup.offsetHeight > window.innerHeight) y = e.clientY - popup.offsetHeight - 16;
  popup.style.left = x + 'px';
  popup.style.top = y + 'px';
}

function sembunyiPopup() {
  document.getElementById('popup').style.display = 'none';
  idxPopup = -1;
}

document.getElementById('carGrid').addEventListener('mousemove', gerakPopup);
document.getElementById('carGrid').addEventListener('mouseleave', sembunyiPopup);

// ---------- Daftar mobil terurut (terbaru dulu) ----------
function tampilDaftarKosong() {
  document.getElementById('daftarSub').textContent = 'Jalankan Iterative atau Recursive untuk melihat hasilnya';
  document.getElementById('daftarList').innerHTML = '';
}

function tampilDaftar() {
  var jumlah = dataHasil.length;
  if (jumlah > 100) jumlah = 100;
  var teks = '';
  for (var i = 0; i < jumlah; i++) {
    var car = dataHasil[dataHasil.length - 1 - i];
    var kelasFuel = car.fuel == 'Diesel' ? 'tag diesel' : 'tag';
    var kelasTrans = car.transmission == 'Automatic' ? 'tag matic' : 'tag';

    teks +=
      '<div class="item">' +
        '<div class="no">#' + (i + 1) + '</div>' +
        '<div class="item-info">' +
          '<div class="nama" title="' + car.name + '">' + car.name + '</div>' +
          '<div class="meta">' +
            '<span class="' + kelasFuel + '">' + car.fuel + '</span> ' +
            '<span class="' + kelasTrans + '">' + car.transmission + '</span> ' +
            '<span class="tag">' + car.km.toLocaleString('id-ID') + ' km</span>' +
          '</div>' +
        '</div>' +
        '<div class="item-kanan">' +
          '<span class="badge-tahun">' + car.year + '</span>' +
          '<span class="item-harga">' + car.price.toLocaleString('id-ID') + '</span>' +
        '</div>' +
      '</div>';
  }
  document.getElementById('daftarSub').textContent =
    'Terbaru lebih dulu · ' + jumlah + ' teratas dari ' + dataHasil.length.toLocaleString('id-ID') + ' · gulir untuk melihat lebih banyak';
  document.getElementById('daftarList').innerHTML = teks;
}

// ---------- Tabel dan grafik (dinamis mengikuti tes yang sudah dijalankan) ----------
function updateTabelDanGrafik() {
  var kasusAktif = document.getElementById('pilihKasus').value;
  records.sort(function (a, b) { return a.n - b.n; });

  var tbody = document.getElementById('recordsBody');
  tbody.innerHTML = '';
  var titikShell = [];
  var titikMerge = [];
  var jumlahBaris = 0;

  for (var i = 0; i < records.length; i++) {
    var r = records[i];
    if (r.kasus != kasusAktif) continue;

    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="kiri">' + r.n.toLocaleString('id-ID') + '</td>' +
      '<td>' + (r.shellT !== null ? r.shellT.toFixed(4) + '<small>' + r.shellB.toLocaleString('id-ID') + ' perbandingan</small>' : '–') + '</td>' +
      '<td>' + (r.mergeT !== null ? r.mergeT.toFixed(4) + '<small>' + r.mergeB.toLocaleString('id-ID') + ' perbandingan</small>' : '–') + '</td>';
    tbody.appendChild(tr);
    jumlahBaris++;

    if (r.shellT !== null) titikShell.push({ x: r.n, y: r.shellT });
    if (r.mergeT !== null) titikMerge.push({ x: r.n, y: r.mergeT });
  }
  document.getElementById('recordsSub').textContent = '(K = ' + kTerakhir + ', ' + kasusAktif + ' · ' + jumlahBaris + ' titik)';
  document.getElementById('hintRecords').style.display = jumlahBaris == 0 ? 'flex' : 'none';

  var titikPrediksi = [];
  var acuan = titikMerge.length > 1 ? titikMerge : titikShell;
  if (acuan.length > 1) {
    var akhir = acuan[acuan.length - 1];
    var denom = akhir.x * Math.log(akhir.x);
    if (denom > 0) {
      var c = akhir.y / denom;
      for (var i = 0; i < acuan.length; i++) {
        var x = acuan[i].x;
        titikPrediksi.push({ x: x, y: x > 1 ? c * x * Math.log(x) : 0 });
      }
    }
  }

  grafik.data.datasets[0].data = titikShell;
  grafik.data.datasets[1].data = titikMerge;
  grafik.data.datasets[2].data = titikPrediksi;
  grafik.update();
}

function resetChart() {
  sembunyiError();
  records = [];
  updateTabelDanGrafik();
  setStatus('Chart & Records sudah di-reset.', false);
}