#!/usr/bin/env node
// Memeriksa seluruh jalur cerita di data/story.json.
// Melaporkan: akhir yang tidak tercapai, nyawa negatif, putaran tanpa akhir,
// dan tautan yang rusak.
//
// Jumlah jalur bisa sangat besar, jadi jalur tidak disalin satu per satu.
// Skrip memakai keterjangkauan, komponen terhubung kuat (SCC), dan hitungan
// jalur, sehingga hasilnya lengkap tanpa kehabisan memori.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const jalur = join(akar, "data", "story.json");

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

const mulai = naskah.mulai;
if (!nodes[mulai]) {
  console.error(`GAGAL: simpul awal "mulai" = "${mulai}" tidak ada di \`nodes\`.`);
  process.exit(1);
}

const semua = Object.keys(nodes);
const pilihanDari = (id) => (Array.isArray(nodes[id]?.pilihan) ? nodes[id].pilihan : []);
const akhir = semua.filter((id) => pilihanDari(id).length === 0);

const galat = [];
const catatan = [];
const tautanRusak = [];

// 1. Keterjangkauan dari simpul awal, sekaligus simpan induk untuk contoh jalur.
const induk = new Map([[mulai, null]]);
const antre = [mulai];
const sisi = new Map(); // id -> daftar tujuan yang sah
for (let i = 0; i < antre.length; i += 1) {
  const id = antre[i];
  const tujuan = [];
  for (const p of pilihanDari(id)) {
    const next = p?.next;
    if (typeof next !== "string" || !nodes[next]) {
      tautanRusak.push(`${id} → ${JSON.stringify(next)}`);
      continue;
    }
    tujuan.push(next);
    if (!induk.has(next)) {
      induk.set(next, id);
      antre.push(next);
    }
  }
  sisi.set(id, tujuan);
}
const tercapai = new Set(induk.keys());

const contohJalur = (id) => {
  const urut = [];
  let kini = id;
  while (kini !== null && kini !== undefined) {
    urut.push(kini);
    kini = induk.get(kini);
  }
  return urut.reverse().join(" → ");
};

// 2. Akhir dan simpul yang tidak tercapai.
const akhirTidakTercapai = akhir.filter((id) => !tercapai.has(id));
if (akhirTidakTercapai.length) {
  galat.push(`akhir tidak tercapai dari "${mulai}": ${akhirTidakTercapai.join(", ")}`);
}
const simpulYatim = semua.filter((id) => !tercapai.has(id));
if (simpulYatim.length) {
  galat.push(`simpul tidak tercapai: ${simpulYatim.join(", ")}`);
}
if (tautanRusak.length) {
  galat.push(`tautan rusak: ${tautanRusak.join(", ")}`);
}

// 3. Nyawa pada simpul yang bisa dicapai.
const nyawaNegatif = [...tercapai].filter((id) => nodes[id]?.status?.nyawa < 0);
for (const id of nyawaNegatif) {
  galat.push(`nyawa negatif (${nodes[id].status.nyawa}) di "${id}", contoh jalur: ${contohJalur(id)}`);
}
for (const id of tercapai) {
  if (!Number.isInteger(nodes[id]?.status?.nyawa)) {
    galat.push(`simpul "${id}" tidak punya status.nyawa bilangan bulat`);
  }
}

// 4. Simpul yang bisa mencapai akhir (penelusuran balik dari semua akhir).
const balik = new Map([...tercapai].map((id) => [id, []]));
for (const id of tercapai) {
  for (const next of sisi.get(id) ?? []) balik.get(next).push(id);
}
const bisaKeAkhir = new Set(akhir.filter((id) => tercapai.has(id)));
const telusurBalik = [...bisaKeAkhir];
for (let i = 0; i < telusurBalik.length; i += 1) {
  for (const sebelumnya of balik.get(telusurBalik[i]) ?? []) {
    if (!bisaKeAkhir.has(sebelumnya)) {
      bisaKeAkhir.add(sebelumnya);
      telusurBalik.push(sebelumnya);
    }
  }
}

// 5. Komponen terhubung kuat (Tarjan). Komponen berisi lebih dari satu simpul,
// atau satu simpul dengan tautan ke dirinya sendiri, adalah putaran.
const nomor = new Map();
const rendah = new Map();
const tumpuk = [];
const diTumpuk = new Set();
let waktu = 0;
const komponen = [];
const kunjungi = (v) => {
  nomor.set(v, waktu);
  rendah.set(v, waktu);
  waktu += 1;
  tumpuk.push(v);
  diTumpuk.add(v);
  for (const w of sisi.get(v) ?? []) {
    if (!nomor.has(w)) {
      kunjungi(w);
      rendah.set(v, Math.min(rendah.get(v), rendah.get(w)));
    } else if (diTumpuk.has(w)) {
      rendah.set(v, Math.min(rendah.get(v), nomor.get(w)));
    }
  }
  if (rendah.get(v) === nomor.get(v)) {
    const bagian = [];
    let w;
    do {
      w = tumpuk.pop();
      diTumpuk.delete(w);
      bagian.push(w);
    } while (w !== v);
    komponen.push(bagian);
  }
};
for (const id of tercapai) if (!nomor.has(id)) kunjungi(id);

const putaran = komponen.filter(
  (bagian) => bagian.length > 1 || (sisi.get(bagian[0]) ?? []).includes(bagian[0]),
);

for (const bagian of putaran) {
  const urut = [...bagian].sort();
  const keluar = bagian.some((id) => bisaKeAkhir.has(id));
  if (keluar) {
    catatan.push(`putaran yang masih bisa keluar ke akhir: ${urut.join(", ")}`);
  } else {
    galat.push(
      `jalur berputar tanpa akhir di ${urut.join(", ")}, ` +
        `contoh jalur: ${contohJalur(urut[0])}`,
    );
  }
}

// 6. Simpul dengan pilihan tetapi tanpa tujuan sah disebut buntu, bukan akhir.
for (const id of tercapai) {
  const pilihan = pilihanDari(id);
  if (pilihan.length > 0 && (sisi.get(id) ?? []).length === 0) {
    galat.push(`simpul "${id}" punya ${pilihan.length} pilihan, tetapi tidak ada tujuan yang sah`);
  }
}

// 7. Hitung semua jalur dari awal sampai akhir. Hanya sah bila tidak ada putaran.
let totalJalur = null;
if (!putaran.length) {
  const derajatMasuk = new Map([...tercapai].map((id) => [id, 0]));
  for (const id of tercapai) {
    for (const next of sisi.get(id) ?? []) derajatMasuk.set(next, derajatMasuk.get(next) + 1);
  }
  const siap = [...tercapai].filter((id) => derajatMasuk.get(id) === 0);
  const topologi = [];
  for (let i = 0; i < siap.length; i += 1) {
    const id = siap[i];
    topologi.push(id);
    for (const next of sisi.get(id) ?? []) {
      derajatMasuk.set(next, derajatMasuk.get(next) - 1);
      if (derajatMasuk.get(next) === 0) siap.push(next);
    }
  }
  const jumlah = new Map([...tercapai].map((id) => [id, 0n]));
  jumlah.set(mulai, 1n);
  for (const id of topologi) {
    for (const next of sisi.get(id) ?? []) {
      jumlah.set(next, jumlah.get(next) + jumlah.get(id));
    }
  }
  totalJalur = akhir
    .filter((id) => tercapai.has(id))
    .reduce((total, id) => total + jumlah.get(id), 0n);
}

// 8. Telusuri keadaan (simpul, nyawa, barang) dengan biaya nyawa dan syarat bukti.
const nyawaAwal = Number.isInteger(nodes[mulai]?.status?.nyawa) ? nodes[mulai].status.nyawa : 0;
const barangAwal = Array.isArray(nodes[mulai]?.status?.barang)
  ? [...new Set(nodes[mulai].status.barang)]
  : [];
const kunciBarang = (barang) => [...barang].sort().join("|");
const barangSesudah = (sekarang, id) => {
  const set = new Set(sekarang);
  for (const b of nodes[id]?.status?.barang ?? []) set.add(b);
  for (const b of nodes[id]?.lepas ?? []) set.delete(b);
  return [...set];
};
const kekuranganSyarat = (barang, p) =>
  (Array.isArray(p?.syarat) ? p.syarat : []).filter((b) => !barang.includes(b));

const pilihanBersyarat = [];
for (const id of semua) {
  pilihanDari(id).forEach((p) => {
    if (Array.isArray(p?.syarat) && p.syarat.length > 0) {
      pilihanBersyarat.push({
        kunci: `${id}|${p.id}`,
        label: `simpul "${id}" pilihan ${p.id} (${p.teks}) butuh: ${p.syarat.join(", ")}`,
      });
    }
  });
}
const syaratTerpenuhi = new Set();
const syaratTerkunci = new Set();

const kunciAwal = `${mulai}|${nyawaAwal}|${kunciBarang(barangAwal)}`;
const keadaan = new Set([kunciAwal]);
const antreKeadaan = [{ id: mulai, nyawa: nyawaAwal, barang: barangAwal }];
const indukKeadaan = new Map([[kunciAwal, null]]);
const akhirDenganNyawa = new Map();
const simpulGagal = new Map();
const simpulBuntu = new Map();
const simpulNyawaRendah = new Set();

const contohJalurKeadaan = (kunci) => {
  const urut = [];
  let kini = kunci;
  while (kini !== null && kini !== undefined) {
    urut.push(String(kini).split("|")[0]);
    kini = indukKeadaan.get(kini);
  }
  return urut.reverse().join(" → ");
};

for (let i = 0; i < antreKeadaan.length; i += 1) {
  const { id, nyawa, barang } = antreKeadaan[i];
  const kunciKeadaan = `${id}|${nyawa}|${kunciBarang(barang)}`;
  const pilihan = pilihanDari(id);
  if (nyawa > 0 && nyawa <= 2) simpulNyawaRendah.add(id);
  if (pilihan.length === 0) {
    const lama = akhirDenganNyawa.get(id);
    if (lama === undefined || nyawa > lama) akhirDenganNyawa.set(id, nyawa);
    continue;
  }
  if (nyawa <= 0) {
    if (!simpulGagal.has(id)) simpulGagal.set(id, { id, nyawa, barang });
    continue;
  }

  let adaPilihanSah = false;
  for (const p of pilihan) {
    const next = p?.next;
    if (typeof next !== "string" || !nodes[next]) continue;
    const kurang = kekuranganSyarat(barang, p);
    if (kurang.length > 0) {
      syaratTerkunci.add(`${id}|${p.id}`);
      continue;
    }
    if (Array.isArray(p?.syarat) && p.syarat.length > 0) {
      syaratTerpenuhi.add(`${id}|${p.id}`);
    }
    adaPilihanSah = true;
    const biaya = typeof p.nyawa === "number" ? p.nyawa : 0;
    const nyawaBaru = Math.max(0, Math.min(nyawa, nodes[next].status.nyawa) + biaya);
    const barangBaru = barangSesudah(barang, next);
    const kunciBaru = `${next}|${nyawaBaru}|${kunciBarang(barangBaru)}`;
    if (!keadaan.has(kunciBaru)) {
      keadaan.add(kunciBaru);
      indukKeadaan.set(kunciBaru, kunciKeadaan);
      antreKeadaan.push({ id: next, nyawa: nyawaBaru, barang: barangBaru });
    }
  }
  if (!adaPilihanSah && !simpulBuntu.has(kunciKeadaan)) {
    simpulBuntu.set(kunciKeadaan, { id, nyawa, barang });
  }
}

const akhirTanpaNyawa = akhir.filter((id) => !akhirDenganNyawa.has(id));
if (akhirTanpaNyawa.length) {
  galat.push(`akhir tidak tercapai dengan syarat bukti dan nyawa cukup: ${akhirTanpaNyawa.join(", ")}`);
}
for (const id of semua) {
  if (nodes[id]?.ceritaRendah !== undefined && !simpulNyawaRendah.has(id)) {
    galat.push(
      `simpul "${id}" punya ceritaRendah, tetapi tidak tercapai saat nyawa rendah (1-2)`,
    );
  }
}
for (const [kunci, state] of simpulBuntu) {
  galat.push(
    `simpul "${state.id}" buntu karena syarat bukti pada keadaan barang [${state.barang.join(", ")}], ` +
      `contoh jalur: ${contohJalurKeadaan(kunci)}`,
  );
}
for (const { kunci, label } of pilihanBersyarat) {
  if (!syaratTerpenuhi.has(kunci)) {
    galat.push(`pilihan bersyarat tidak pernah bisa diambil: ${label}`);
  } else if (!syaratTerkunci.has(kunci)) {
    catatan.push(`syarat selalu terpenuhi di semua jalur: ${label}`);
  }
}

console.log(`Simpul: ${semua.length} | akhir: ${akhir.length} | tercapai: ${tercapai.size}`);
console.log(`Akhir tercapai: ${akhir.length - akhirTidakTercapai.length} dari ${akhir.length}`);
console.log(
  totalJalur === null
    ? "Jumlah jalur: tidak dihitung karena ada putaran"
    : `Jalur struktural dari "${mulai}" ke akhir (tanpa syarat bukti): ${totalJalur}`,
);
console.log(`Keadaan (simpul, nyawa, barang): ${keadaan.size}`);
if (pilihanBersyarat.length) {
  console.log(
    `Pilihan bersyarat: ${pilihanBersyarat.length} | terpenuhi: ${syaratTerpenuhi.size} | pernah terkunci: ${syaratTerkunci.size}`,
  );
}
if (simpulGagal.size) {
  console.log(
    `Simpul yang bisa berakhir karena nyawa habis: ${[...simpulGagal.keys()].sort().join(", ")}`,
  );
}
for (const c of catatan) console.warn(`PERINGATAN: ${c}`);

if (galat.length) {
  console.error(`\nGAGAL: ${galat.length} masalah`);
  for (const g of galat) console.error(`- ${g}`);
  process.exit(1);
}
console.log(
  "LULUS: semua akhir tercapai, tidak ada nyawa negatif, tidak ada putaran tanpa akhir, tidak ada simpul buntu karena syarat bukti.",
);
