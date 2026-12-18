#!/usr/bin/env node
// Memeriksa data/story.json: tautan pilihan, keterjangkauan, dan simpul akhir.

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
// Ambil pilihan sebuah simpul; catat bila bentuknya salah.
const pilihanDari = (id) => {
  const pilihan = nodes[id]?.pilihan;
  if (!Array.isArray(pilihan)) {
    gagal(`simpul "${id}": \`pilihan\` harus berupa array`);
    return [];
  }
  return pilihan;
};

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

// Simpul akhir: tepat 21 (15 akhir bab 12 + 6 akhir bab 15), `pilihan: []`, dan bisa dicapai.
const JUMLAH_AKHIR = 21;
const akhir = semua.filter((id) => Array.isArray(nodes[id]?.pilihan) && nodes[id].pilihan.length === 0);
if (akhir.length !== JUMLAH_AKHIR) {
  gagal(`jumlah simpul akhir ${akhir.length}, harus ${JUMLAH_AKHIR}; ditemukan: ${akhir.join(", ") || "tidak ada"}`);
}

// Petunjuk untuk tiap akhir yang belum ditemukan: harus ada dan menyebut bab yang sah.
const jalurPetunjuk = join(akar, "data", "petunjuk-akhir.json");
let petunjukAkhir = {};
try {
  petunjukAkhir = JSON.parse(readFileSync(jalurPetunjuk, "utf8"));
} catch (e) {
  gagal(`gagal membaca data/petunjuk-akhir.json: ${e.message}`);
}
if (!petunjukAkhir || typeof petunjukAkhir !== "object" || Array.isArray(petunjukAkhir)) {
  gagal("data/petunjuk-akhir.json harus berupa objek id akhir ke teks petunjuk");
  petunjukAkhir = {};
}
const daftarBab = new Set(semua.map((id) => nodes[id]?.bab).filter((b) => Number.isInteger(b)));
for (const id of akhir) {
  const teks = petunjukAkhir[id];
  if (typeof teks !== "string" || !teks.trim()) {
    gagal(`akhir "${id}" tidak punya petunjuk di data/petunjuk-akhir.json`);
    continue;
  }
  const babDisebut = [...teks.matchAll(/\bbab\s+(\d+)\b/gi)].map((m) => Number(m[1]));
  if (babDisebut.length === 0) {
    gagal(`petunjuk akhir "${id}" tidak menyebut bab yang perlu dicoba`);
  }
  for (const b of babDisebut) {
    if (!daftarBab.has(b)) gagal(`petunjuk akhir "${id}" menyebut bab ${b} yang tidak ada`);
  }
}
for (const id of Object.keys(petunjukAkhir)) {
  if (!akhir.includes(id)) gagal(`petunjuk untuk "${id}" bukan simpul akhir`);
}

// Simpul dengan pilihan tetapi tanpa tujuan disebut buntu, bukan akhir.
for (const id of semua) {
  const pilihan = Array.isArray(nodes[id]?.pilihan) ? nodes[id].pilihan : [];
  if (pilihan.length > 0 && pilihan.every((p) => p?.next === null)) {
    gagal(`simpul "${id}" punya ${pilihan.length} pilihan tetapi semua \`next\` null; pakai \`pilihan: []\` untuk simpul akhir`);
  }
}

// Ringkasan dan hasil.
console.log(`Simpul: ${semua.length} | tercapai: ${tercapai.size} | akhir: ${akhir.join(", ") || "tidak ada"}`);
if (galat.length) {
  console.error(`\nGAGAL: ${galat.length} masalah`);
  for (const g of galat) console.error(`- ${g}`);
  process.exit(1);
}
console.log("LULUS: semua pemeriksaan terpenuhi.");
