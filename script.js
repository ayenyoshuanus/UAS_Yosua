const STORAGE_KEY = "karirkini_data_lowongan_v1";
let daftarLowongan = [];

function simpanKeLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(daftarLowongan));
}

function muatDariLocalStorage() {
  const tersimpan = localStorage.getItem(STORAGE_KEY);
  if (tersimpan) {
    try {
      const parsed = JSON.parse(tersimpan);
      if (Array.isArray(parsed) && parsed.length > 0) {
        daftarLowongan = parsed;
        return true;
      }
    } catch (e) {
      console.error("Gagal membaca localStorage:", e);
    }
  }
  return false;
}

function formatTanggalIndonesia(tanggalIso) {
  if (!tanggalIso) return "-";
  const bagian = tanggalIso.split("-");
  if (bagian.length !== 3) return tanggalIso;
  const namaBulan = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
  ];
  const indeksBulan = parseInt(bagian[1], 10) - 1;
  return `${bagian[2]} ${namaBulan[indeksBulan] || bagian[1]} ${bagian[0]}`;
}

function ambilDataLowonganAjax(timpaLocalStorage = false) {
  const $status = $("#ajaxStatus");
  $status
    .removeClass("alert-success alert-error")
    .addClass("alert-info")
    .text("Sedang mengambil data lowongan dari server (lowongan.json)...")
    .fadeIn(200);

  $.ajax({
    url: "lowongan.json",
    method: "GET",
    dataType: "json",
    cache: false,
    success: function (response) {
      if (Array.isArray(response)) {
        if (timpaLocalStorage || daftarLowongan.length === 0) {
          daftarLowongan = response;
          simpanKeLocalStorage();
        }
        renderTabelLowongan();
        $status
          .removeClass("alert-info alert-error")
          .addClass("alert-success")
          .html("<strong>Berhasil!</strong> Data lowongan dari <code>lowongan.json</code> berhasil dimuat tanpa memuat ulang halaman.")
          .fadeIn(250);
      } else {
        $status
          .removeClass("alert-info alert-success")
          .addClass("alert-error")
          .text("Format data JSON tidak valid.")
          .fadeIn(250);
      }
    },
    error: function (xhr, status, error) {
      $status
        .removeClass("alert-info alert-success")
        .addClass("alert-error")
        .html(
          `<strong>Gagal memuat lowongan.json!</strong> Pastikan halaman dibuka melalui Live Server / HTTP server (Status: ${status || error}).`
        )
        .fadeIn(250);
      renderTabelLowongan();
    }
  });
}

function renderTabelLowongan() {
  const tbody = document.getElementById("tbodyLowongan");
  const pesanKosong = document.getElementById("pesanKosong");
  const kataKunci = $("#inputCari").val().toLowerCase().trim();
  const kategoriDipilih = $("#filterKategori").val();

  $("#tbodyLowongan").html("");

  let nomorUrut = 0;

  for (let i = 0; i < daftarLowongan.length; i++) {
    const item = daftarLowongan[i];

    if (kategoriDipilih !== "Semua" && item.kategori !== kategoriDipilih) {
      continue;
    }

    const teksGabungan = `${item.posisi} ${item.perusahaan} ${item.lokasi} ${item.persyaratan}`.toLowerCase();
    if (kataKunci !== "" && !teksGabungan.includes(kataKunci)) {
      continue;
    }

    nomorUrut++;

    
    let kelasBadge = "cat-magang";
    if (item.kategori === "Full-Time") {
      kelasBadge = "cat-fulltime";
    } else if (item.kategori === "Part-Time") {
      kelasBadge = "cat-parttime";
    }

    const tr = document.createElement("tr");
    tr.setAttribute("data-id", item.id);

    tr.innerHTML = `
      <td>${nomorUrut}</td>
      <td>
        <strong>${item.posisi}</strong><br>
        <span style="color:#475569; font-size:0.85rem;">${item.perusahaan}</span>
      </td>
      <td><span class="badge-cat ${kelasBadge}">${item.kategori}</span></td>
      <td>${item.lokasi}</td>
      <td>${item.persyaratan}</td>
      <td><strong>${formatTanggalIndonesia(item.tenggat)}</strong></td>
      <td>
        <span style="font-size:0.85rem;">${item.email}</span><br>
        <span style="font-size:0.85rem; color:#475569;">${item.telepon}</span>
      </td>
      <td>
        <button type="button" class="btn btn-danger btn-hapus" data-id="${item.id}">Hapus</button>
      </td>
    `;

    $("#tbodyLowongan").append(tr);
  }

  $("#jumlahData").text(nomorUrut);

  if (nomorUrut === 0) {
    pesanKosong.style.display = "block";
  } else {
    pesanKosong.style.display = "none";
  }
}

function hapusLowonganById(idTarget, elemenBaris) {
  let indeksDitemukan = -1;

  for (let i = 0; i < daftarLowongan.length; i++) {
    if (daftarLowongan[i].id === idTarget) {
      indeksDitemukan = i;
      break; 
    }
  }

  if (indeksDitemukan !== -1) {
    daftarLowongan.splice(indeksDitemukan, 1);
    simpanKeLocalStorage();

    $(elemenBaris).fadeOut(200, function () {
      $(this).remove();
      renderTabelLowongan();
    });

    $("#ajaxStatus")
      .removeClass("alert-info alert-error")
      .addClass("alert-success")
      .text("Data lowongan berhasil dihapus dari daftar.")
      .fadeIn(200);
  }
}

function setErrorField(idInput, idError, pesan) {
  const elInput = document.getElementById(idInput);
  const elError = document.getElementById(idError);
  if (pesan) {
    elInput.classList.add("input-error");
    elError.textContent = pesan;
    return false;
  } else {
    elInput.classList.remove("input-error");
    elError.textContent = "";
    return true;
  }
}

function validasiFormulir() {
  let valid = true;

  const posisi = document.getElementById("posisi").value.trim();
  const perusahaan = document.getElementById("perusahaan").value.trim();
  const kategori = document.getElementById("kategori").value;
  const lokasi = document.getElementById("lokasi").value.trim();
  const email = document.getElementById("email").value.trim();
  const telepon = document.getElementById("telepon").value.trim();
  const tenggat = document.getElementById("tenggat").value;
  const persyaratan = document.getElementById("persyaratan").value.trim();

  if (posisi === "") {
    valid = setErrorField("posisi", "err-posisi", "Nama posisi wajib diisi.") && valid;
  } else if (posisi.length < 3) {
    valid = setErrorField("posisi", "err-posisi", "Nama posisi minimal 3 karakter.") && valid;
  } else {
    setErrorField("posisi", "err-posisi", "");
  }

  if (perusahaan === "") {
    valid = setErrorField("perusahaan", "err-perusahaan", "Nama perusahaan wajib diisi.") && valid;
  } else {
    setErrorField("perusahaan", "err-perusahaan", "");
  }

  if (kategori === "") {
    valid = setErrorField("kategori", "err-kategori", "Silakan pilih kategori lowongan.") && valid;
  } else {
    setErrorField("kategori", "err-kategori", "");
  }

  if (lokasi === "") {
    valid = setErrorField("lokasi", "err-lokasi", "Lokasi penempatan wajib diisi.") && valid;
  } else {
    setErrorField("lokasi", "err-lokasi", "");
  }

  const polaEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (email === "") {
    valid = setErrorField("email", "err-email", "Email HRD wajib diisi.") && valid;
  } else if (!polaEmail.test(email)) {
    valid = setErrorField("email", "err-email", "Format email tidak valid (contoh: hrd@perusahaan.co.id).") && valid;
  } else {
    setErrorField("email", "err-email", "");
  }

  const polaTelepon = /^(\+62|62|0)8[1-9][0-9]{7,11}$/;
  if (telepon === "") {
    valid = setErrorField("telepon", "err-telepon", "Nomor telepon wajib diisi.") && valid;
  } else if (!polaTelepon.test(telepon)) {
    valid = setErrorField("telepon", "err-telepon", "Nomor telepon harus diawali 08 atau +62 (10–14 digit angka).") && valid;
  } else {
    setErrorField("telepon", "err-telepon", "");
  }

  if (tenggat === "") {
    valid = setErrorField("tenggat", "err-tenggat", "Tenggat pendaftaran wajib ditentukan.") && valid;
  } else {
    setErrorField("tenggat", "err-tenggat", "");
  }

  if (persyaratan === "") {
    valid = setErrorField("persyaratan", "err-persyaratan", "Persyaratan utama wajib diisi.") && valid;
  } else if (persyaratan.length < 10) {
    valid = setErrorField("persyaratan", "err-persyaratan", "Tuliskan persyaratan minimal 10 karakter.") && valid;
  } else {
    setErrorField("persyaratan", "err-persyaratan", "");
  }

  return valid;
}

document.addEventListener("DOMContentLoaded", function () {
  // Cek localStorage terlebih dahulu, lalu muat data JSON via AJAX
  const adaDataLokal = muatDariLocalStorage();
  if (adaDataLokal) {
    renderTabelLowongan();
    $("#ajaxStatus")
      .addClass("alert-info")
      .text("Menampilkan data tersimpan dari browser. Klik 'Muat Ulang Data JSON (AJAX)' untuk menyegarkan dari lowongan.json.")
      .show();
  } else {
    ambilDataLowonganAjax(true);
  }

  const formLowongan = document.getElementById("formLowongan");
  formLowongan.addEventListener("submit", function (event) {
    event.preventDefault();

    const $notif = $("#formNotifikasi");

    if (!validasiFormulir()) {
      $notif
        .removeClass("alert-success")
        .addClass("alert-error")
        .html("<strong>Pengiriman ditolak!</strong> Harap periksa dan perbaiki kolom yang ditandai merah.")
        .fadeIn(200);
      return;
    }

    const dataBaru = {
      id: "LWG-" + Date.now(),
      posisi: $("#posisi").val().trim(),
      perusahaan: $("#perusahaan").val().trim(),
      kategori: $("#kategori").val(),
      lokasi: $("#lokasi").val().trim(),
      email: $("#email").val().trim(),
      telepon: $("#telepon").val().trim(),
      tenggat: $("#tenggat").val(),
      persyaratan: $("#persyaratan").val().trim()
    };

    daftarLowongan.unshift(dataBaru);
    simpanKeLocalStorage();
    renderTabelLowongan();

    formLowongan.reset();
    $notif
      .removeClass("alert-error")
      .addClass("alert-success")
      .html(`<strong>Berhasil!</strong> Lowongan <em>${dataBaru.posisi}</em> di <em>${dataBaru.perusahaan}</em> telah ditambahkan ke daftar.`)
      .fadeIn(250);
  });

  document.getElementById("btnResetForm").addEventListener("click", function () {
    $(".error-msg").text("");
    $("input, select, textarea").removeClass("input-error");
    $("#formNotifikasi").fadeOut(150);
  });

  document.getElementById("filterKategori").addEventListener("change", function () {
    renderTabelLowongan();
  });

  $("#btnMuatJson").click(function () {
    ambilDataLowonganAjax(true);
  });

  $("#btnTogglePanduan").click(function () {
    $("#panelPanduan").slideToggle(250);
  });

  $("#inputCari").keyup(function () {
    renderTabelLowongan();
  });

  $("#formLowongan input, #formLowongan select, #formLowongan textarea")
    .focus(function () {
      $(this).css("background-color", "#f8fafc");
    })
    .blur(function () {
      $(this).css("background-color", "");
    });

  $("#tbodyLowongan")
    .on("mouseenter", "tr", function () {
      $(this).addClass("row-hover");
    })
    .on("mouseleave", "tr", function () {
      $(this).removeClass("row-hover");
    });

  $("#tbodyLowongan").on("click", ".btn-hapus", function () {
    const idLowongan = $(this).data("id");
    const barisTr = $(this).closest("tr");
    hapusLowonganById(idLowongan, barisTr);
  });
});
