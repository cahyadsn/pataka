#!/usr/bin/env node
// Memeriksa data/story.json: tautan pilihan, keterjangkauan, simpul akhir,
// syarat bukti, dan barang yang lepas.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const jalur = join(akar, "data", "story.json");

const galat = [];
const gagal = (pesan) => galat.push(pesan);

let naskah;
try {
  naskah = JSON.parse(readFileSync(jalur, "utf8"));
} catch (e) {
  console.error(`GAGAL membaca ${jalur}: ${e.message}`);
  process.exit(1);
}

const nodes = naskah?.nodes;
if (!nodes || typeof nodes !== "object" || Array.isArray(nodes)) {
  console.error("GAGAL: `nodes` tidak ada atau bukan objek.");
  process.exit(1);
}

const semua = Object.keys(nodes);
const daftarBab = new Set(semua.map((id) => nodes[id]?.bab).filter((b) => Number.isInteger(b)));
// Ambil pilihan sebuah simpul; catat bila bentuknya salah.
const pilihanDari = (id) => {
  const pilihan = nodes[id]?.pilihan;
  if (!Array.isArray(pilihan)) {
    gagal(`simpul "${id}": \`pilihan\` harus berupa array`);
    return [];
  }
  return pilihan;
};

// Semua barang yang dikenal, dari status.barang semua simpul.
const semuaBarang = new Set();
const semuaSyarat = new Set();
for (const id of semua) {
  const barang = nodes[id]?.status?.barang;
  if (!Array.isArray(barang)) {
    gagal(`simpul "${id}": \`status.barang\` harus berupa array`);
    continue;
  }
  barang.forEach((b, i) => {
    if (typeof b !== "string" || !b.trim()) {
      gagal(`simpul "${id}": \`status.barang\` ke-${i + 1} harus teks yang tidak kosong`);
    } else {
      semuaBarang.add(b);
    }
  });
}

// Simpul awal.
const mulai = naskah.mulai;
if (!nodes[mulai]) gagal(`simpul awal \`mulai\` = "${mulai}" tidak ada di \`nodes\``);

// Setiap `next` harus menunjuk simpul yang ada.
for (const id of semua) {
  pilihanDari(id).forEach((p, i) => {
    if (p?.next === null) return;
    if (typeof p?.next !== "string") {
      gagal(`simpul "${id}" pilihan ke-${i + 1} (${JSON.stringify(p?.teks)}): \`next\` harus teks atau null`);
    } else if (!nodes[p.next]) {
      gagal(`simpul "${id}" pilihan ke-${i + 1} (${JSON.stringify(p?.teks)}): \`next\` = "${p.next}" tidak ada di \`nodes\``);
    }
  });
}

// Bab 3 dan bab 7: tiap pilihan dalam satu simpul harus menuju simpul berbeda,
// agar pilihan punya akibat dan tidak ada pilihan hiasan.
const BAB_BERAKIBAT = [3, 7];
for (const id of semua) {
  if (!BAB_BERAKIBAT.includes(nodes[id]?.bab)) continue;
  const pilihan = pilihanDari(id);
  if (pilihan.length < 2) continue;
  const tujuan = pilihan.map((p) => p?.next);
  if (new Set(tujuan).size < pilihan.length) {
    gagal(
      `simpul "${id}" (bab ${nodes[id].bab}): semua pilihan harus menuju simpul yang berbeda`,
    );
  }
}

// Bab 4-15: tiap simpul tahu dari mana pemain datang. Simpul bab 4-6 dan
// titik gabung (lebih dari satu asal) di bab 7-15 wajib punya kalimat
// `kedatangan` sendiri untuk tiap pilihan yang masuk.
const BAB_KEDATANGAN = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const asalKe = new Map();
for (const id of semua) {
  for (const p of pilihanDari(id)) {
    if (typeof p?.next === "string" && nodes[p.next]) {
      if (!asalKe.has(p.next)) asalKe.set(p.next, new Set());
      asalKe.get(p.next).add(id);
    }
  }
}
for (const id of semua) {
  const node = nodes[id];
  const asal = asalKe.get(id) ?? new Set();
  const wajib = BAB_KEDATANGAN.includes(node?.bab) && asal.size > 1;
  if (node?.kedatangan === undefined) {
    if (wajib) gagal(`simpul "${id}" (bab ${node?.bab}): wajib punya \`kedatangan\``);
    continue;
  }
  if (!Array.isArray(node.kedatangan) || node.kedatangan.length === 0) {
    gagal(`simpul "${id}": \`kedatangan\` harus array yang tidak kosong`);
    continue;
  }
  const sudah = new Set();
  const teksUnik = new Set();
  node.kedatangan.forEach((k, i) => {
    const label = `simpul "${id}": \`kedatangan\` ke-${i + 1}`;
    if (!k || typeof k !== "object") {
      gagal(`${label}: harus objek berisi \`dari\` dan \`teks\``);
      return;
    }
    if (typeof k.dari !== "string" || !k.dari.trim()) {
      gagal(`${label}: \`dari\` harus teks yang tidak kosong`);
    } else if (!nodes[k.dari]) {
      gagal(`${label}: \`dari\` = "${k.dari}" tidak ada di \`nodes\``);
    } else if (!asal.has(k.dari)) {
      gagal(`${label}: simpul "${k.dari}" tidak punya pilihan yang menuju "${id}"`);
    } else if (sudah.has(k.dari)) {
      gagal(`${label}: \`dari\` = "${k.dari}" dipakai lebih dari sekali`);
    } else {
      sudah.add(k.dari);
    }
    if (typeof k.teks !== "string" || !k.teks.trim()) {
      gagal(`${label}: \`teks\` harus teks yang tidak kosong`);
    } else if (teksUnik.has(k.teks.trim())) {
      gagal(`${label}: \`teks\` sama dengan butir lain di simpul ini`);
    } else {
      teksUnik.add(k.teks.trim());
    }
  });
  for (const dari of asal) {
    if (!sudah.has(dari)) {
      gagal(`simpul "${id}": tidak punya \`kedatangan\` dari simpul "${dari}"`);
    }
  }
}

// Biaya nyawa, syarat bukti, teks pengganti, dan barang yang lepas.
for (const id of semua) {
  const node = nodes[id];
    if (
    node?.ceritaRendah !== undefined &&
    (typeof node.ceritaRendah !== "string" || !node.ceritaRendah.trim())
  ) {
    gagal(`simpul "${id}": \`ceritaRendah\` harus teks yang tidak kosong`);
  }

  const adaPenandaBukti =
    typeof node?.cerita === "string" &&
    (node.cerita.includes("{bukti}") || node?.ceritaRendah?.includes("{bukti}"));
  if (adaPenandaBukti && !Array.isArray(node?.kalimatBukti)) {
    gagal(`simpul "${id}": penanda {bukti} butuh \`kalimatBukti\``);
  }
  if (node?.kalimatBukti !== undefined) {
    if (!Array.isArray(node.kalimatBukti) || node.kalimatBukti.length === 0) {
      gagal(`simpul "${id}": \`kalimatBukti\` harus array yang tidak kosong`);
    } else {
      if (
        !(typeof node.cerita === "string" && node.cerita.includes("{bukti}")) &&
        !(typeof node.ceritaRendah === "string" && node.ceritaRendah.includes("{bukti}"))
      ) {
        gagal(`simpul "${id}": \`kalimatBukti\` butuh penanda {bukti} di \`cerita\``);
      }
      node.kalimatBukti.forEach((k, i) => {
        const label = `simpul "${id}": \`kalimatBukti\` ke-${i + 1}`;
        if (typeof k?.teks !== "string" || !k.teks.trim()) {
          gagal(`${label}: \`teks\` harus teks yang tidak kosong`);
        }
        if (!Array.isArray(k?.barang) || k.barang.length === 0) {
          gagal(`${label}: \`barang\` harus array teks yang tidak kosong`);
          return;
        }
        const unik = new Set();
        for (const b of k.barang) {
          if (typeof b !== "string" || !b.trim()) {
            gagal(`${label}: setiap \`barang\` harus teks yang tidak kosong`);
          } else if (!semuaBarang.has(b)) {
            gagal(`${label}: barang "${b}" bukan barang yang dikenal`);
          } else if (unik.has(b)) {
            gagal(`${label}: barang "${b}" dipakai lebih dari sekali`);
          }
          unik.add(b);
        }
      });
    }
  }


  if (node?.lepas !== undefined) {
    if (!Array.isArray(node.lepas)) {
      gagal(`simpul "${id}": \`lepas\` harus berupa array`);
    } else {
      const unik = new Set();
      node.lepas.forEach((b, i) => {
        if (typeof b !== "string" || !b.trim()) {
          gagal(`simpul "${id}": \`lepas\` ke-${i + 1} harus teks yang tidak kosong`);
        } else if (!semuaBarang.has(b)) {
          gagal(`simpul "${id}": \`lepas\` menyebut barang tidak dikenal "${b}"`);
        } else if (unik.has(b)) {
          gagal(`simpul "${id}": \`lepas\` menyebut "${b}" lebih dari sekali`);
        }
        unik.add(b);
      });
    }
  }

  const idPilihan = new Set();
  pilihanDari(id).forEach((p, i) => {
    if (typeof p?.id === "string") {
      if (idPilihan.has(p.id)) {
        gagal(`simpul "${id}": id pilihan "${p.id}" dipakai lebih dari sekali`);
      }
      idPilihan.add(p.id);
    }
    if (p?.nyawa === undefined) return;
    if (!Number.isInteger(p.nyawa) || p.nyawa >= 0) {
      gagal(`simpul "${id}" pilihan ke-${i + 1}: \`nyawa\` harus bilangan bulat negatif`);
    }
  });

  pilihanDari(id).forEach((p, i) => {
    if (p?.petunjukSyarat !== undefined) {
      const label = `simpul "${id}" pilihan ke-${i + 1}`;
      if (typeof p.petunjukSyarat !== "string" || !p.petunjukSyarat.trim()) {
        gagal(`${label}: \`petunjukSyarat\` harus teks yang tidak kosong`);
      } else if (!Array.isArray(p.syarat) || p.syarat.length === 0) {
        gagal(`${label}: \`petunjukSyarat\` hanya untuk pilihan bersyarat`);
      } else {
        const babDisebut = [...p.petunjukSyarat.matchAll(/\bbab\s+(\d+)\b/gi)].map((m) =>
          Number(m[1]),
        );
        if (babDisebut.length === 0) {
          gagal(`${label}: \`petunjukSyarat\` harus menyebut bab asal bukti`);
        }
        for (const b of babDisebut) {
          if (!daftarBab.has(b)) {
            gagal(`${label}: \`petunjukSyarat\` menyebut bab ${b} yang tidak ada`);
          }
        }
      }
    }
    if (Array.isArray(p?.syarat)) {
      for (const b of p.syarat) {
        if (typeof b === "string" && b.trim()) semuaSyarat.add(b);
      }
    }
    if (p?.syarat === undefined) return;
    if (!Array.isArray(p.syarat) || p.syarat.length === 0) {
      gagal(
        `simpul "${id}" pilihan ke-${i + 1}: \`syarat\` harus array teks yang tidak kosong`,
      );
      return;
    }
    if (typeof p.petunjukSyarat !== "string" || !p.petunjukSyarat.trim()) {
      gagal(
        `simpul "${id}" pilihan ke-${i + 1}: pilihan bersyarat wajib punya \`petunjukSyarat\``,
      );
    }
    const unik = new Set();
    for (const b of p.syarat) {
      if (typeof b !== "string" || !b.trim()) {
        gagal(
          `simpul "${id}" pilihan ke-${i + 1}: setiap \`syarat\` harus teks yang tidak kosong`,
        );
      } else if (!semuaBarang.has(b)) {
        gagal(
          `simpul "${id}" pilihan ke-${i + 1}: syarat "${b}" bukan barang yang dikenal`,
        );
      } else if (unik.has(b)) {
        gagal(
          `simpul "${id}" pilihan ke-${i + 1}: syarat menyebut "${b}" lebih dari sekali`,
        );
      }
      unik.add(b);
    }
  });
}

// Barang bukti wajib membuka minimal satu pilihan. Alat dan benda akhir dikecualikan.
const BUKAN_BUKTI = new Set([
  "pelita",
  "piagem",
  "pataka asli",
  "cincin adipati",
  "catatan",
  "lontar kuning",
  "satu lembar lontar",
]);
const semuaBukti = [...semuaBarang].filter((b) => !BUKAN_BUKTI.has(b));
const buktiMenganggur = semuaBukti.filter((b) => !semuaSyarat.has(b));
for (const b of buktiMenganggur) {
  gagal(`barang bukti "${b}" tidak dipakai sebagai syarat pilihan`);
}

// Semua simpul harus bisa dicapai dari simpul awal.
const tercapai = new Set();
if (nodes[mulai]) {
  tercapai.add(mulai);
  const antre = [mulai];
  while (antre.length) {
    for (const p of pilihanDari(antre.shift())) {
      if (nodes[p?.next] && !tercapai.has(p.next)) {
        tercapai.add(p.next);
        antre.push(p.next);
      }
    }
  }
}
const yatim = semua.filter((id) => !tercapai.has(id));
if (yatim.length) gagal(`simpul tidak bisa dicapai dari "${mulai}": ${yatim.join(", ")}`);

// Simpul akhir: tepat 23 (15 akhir bab 12 + 8 akhir bab 15), `pilihan: []`, dan bisa dicapai.
const JUMLAH_AKHIR = 23;
const akhir = semua.filter((id) => Array.isArray(nodes[id]?.pilihan) && nodes[id].pilihan.length === 0);
if (akhir.length !== JUMLAH_AKHIR) {
  gagal(`jumlah simpul akhir ${akhir.length}, harus ${JUMLAH_AKHIR}; ditemukan: ${akhir.join(", ") || "tidak ada"}`);
}

// Petunjuk untuk tiap akhir yang belum ditemukan: ada di simpul akhir dan menyebut bab yang sah.
for (const id of akhir) {
  const teks = nodes[id]?.petunjuk;
  if (typeof teks !== "string" || !teks.trim()) {
    gagal(`akhir "${id}" tidak punya \`petunjuk\` yang tidak kosong`);
    continue;
  }
  const babDisebut = [...teks.matchAll(/\bbab\s+(\d+)\b/gi)].map((m) => Number(m[1]));
  if (babDisebut.length === 0) {
    gagal(`petunjuk akhir "${id}" tidak menyebut bab yang perlu dicoba`);
  }
  for (const b of babDisebut) {
    if (!daftarBab.has(b)) gagal(`petunjuk akhir "${id}" menyebut bab ${b} yang tidak ada`);
  }

  const rinci = nodes[id]?.petunjukRinci;
  if (typeof rinci !== "string" || !rinci.trim()) {
    gagal(`akhir "${id}" tidak punya \`petunjukRinci\` yang tidak kosong`);
  } else {
    if (rinci.trim() === teks.trim()) {
      gagal(`petunjuk rinci akhir "${id}" harus berbeda dari \`petunjuk\``);
    }
    const babRinci = [...rinci.matchAll(/\bbab\s+(\d+)\b/gi)].map((m) => Number(m[1]));
    if (babRinci.length === 0) {
      gagal(`petunjuk rinci akhir "${id}" tidak menyebut bab yang perlu dicoba`);
    }
    for (const b of babRinci) {
      if (!daftarBab.has(b)) gagal(`petunjuk rinci akhir "${id}" menyebut bab ${b} yang tidak ada`);
    }
  }
}
for (const id of semua) {
  if (!akhir.includes(id) && nodes[id]?.petunjuk !== undefined) {
    gagal(`simpul "${id}" bukan akhir tetapi punya \`petunjuk\``);
  }
  if (!akhir.includes(id) && nodes[id]?.petunjukRinci !== undefined) {
    gagal(`simpul "${id}" bukan akhir tetapi punya \`petunjukRinci\``);
  }
}

// Simpul dengan pilihan tetapi tanpa tujuan disebut buntu, bukan akhir.
for (const id of semua) {
  const pilihan = Array.isArray(nodes[id]?.pilihan) ? nodes[id].pilihan : [];
  if (pilihan.length > 0 && pilihan.every((p) => p?.next === null)) {
    gagal(`simpul "${id}" punya ${pilihan.length} pilihan tetapi semua \`next\` null; pakai \`pilihan: []\` untuk simpul akhir`);
  }
}

// Ringkasan dan hasil.
const jumlahBersyarat = semua.reduce(
  (n, id) => n + pilihanDari(id).filter((p) => Array.isArray(p?.syarat) && p.syarat.length > 0).length,
  0,
);
const jumlahLepas = semua.filter(
  (id) => Array.isArray(nodes[id]?.lepas) && nodes[id].lepas.length > 0,
).length;
const jumlahKedatangan = semua.reduce(
  (n, id) => n + (Array.isArray(nodes[id]?.kedatangan) ? nodes[id].kedatangan.length : 0),
  0,
);
console.log(
  `Simpul: ${semua.length} | tercapai: ${tercapai.size} | akhir: ${akhir.join(", ") || "tidak ada"} | pilihan bersyarat: ${jumlahBersyarat} | simpul melepas barang: ${jumlahLepas} | kalimat kedatangan: ${jumlahKedatangan} | bukti terpakai: ${semuaBukti.length - buktiMenganggur.length}/${semuaBukti.length}`,
);
if (galat.length) {
  console.error(`\nGAGAL: ${galat.length} masalah`);
  for (const g of galat) console.error(`- ${g}`);
  process.exit(1);
}
console.log("LULUS: semua pemeriksaan terpenuhi.");
