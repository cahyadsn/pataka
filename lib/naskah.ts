export type Pilihan = {
  id: string;
  teks: string;
  next: string | null;
  /** Biaya nyawa bila pilihan ini diambil. Nilainya bilangan bulat negatif. */
  nyawa?: number;
  /** Barang & bukti yang harus dibawa agar pilihan ini bisa diambil. */
  syarat?: string[];
  /** Tempat dan bab asal bukti, tampil saat syarat belum terpenuhi. */
  petunjukSyarat?: string;
};

export type Status = {
  nyawa: number;
  petunjuk: string[];
  /** Barang & bukti yang dipegang saat ini. */
  barang: string[];
  lokasi: string;
};

export type KalimatBukti = {
  /** Barang yang harus dibawa agar kalimat ini tampil. */
  barang: string[];
  teks: string;
};

export type Kedatangan = {
  /** Id simpul asal pemain. */
  dari: string;
  /** Kalimat pembuka yang tampil saat pemain datang dari simpul itu. */
  teks: string;
};

export type BabNode = {
  bab: number;
  judul: string;
  cerita: string;
  /** Teks pengganti saat nyawa tinggal 2 atau kurang. */
  ceritaRendah?: string;
  /** Kalimat tambahan yang mengisi penanda {bukti} sesuai barang yang dibawa. */
  kalimatBukti?: KalimatBukti[];
  /** Kalimat pembuka berbeda menurut simpul asal pemain. */
  kedatangan?: Kedatangan[];
  status: Status;
  pilihan: Pilihan[];
  /** Petunjuk bab dan pilihan untuk simpul akhir yang belum ditemukan. */
  petunjuk?: string;
  /** Petunjuk kedua yang lebih rinci untuk akhir yang belum ditemukan. */
  petunjukRinci?: string;
  /** Barang & bukti yang lepas saat memasuki simpul ini. */
  lepas?: string[];
};

export type Naskah = {
  judul: string;
  latar: string;
  mulai: string;
  nodes: Record<string, BabNode>;
};

import data from "@/data/story.json";

export const NASKAH = data as Naskah;
export const NODE_AWAL = NASKAH.mulai;
export const LATAR = NASKAH.latar;

/** Nyawa maksimum yang dipakai naskah, dihitung dari semua simpul. */
export const NYAWA_MAKS = Math.max(
  ...Object.values(NASKAH.nodes).map((n) => n.status.nyawa),
);

export type AkhirDaftar = {
  id: string;
  bab: number;
  judul: string;
  /** Petunjuk singkat bab dan pilihan yang membuka akhir ini. */
  petunjuk: string;
  /** Petunjuk rinci yang tampil setelah bab akhir itu pernah dicapai. */
  petunjukRinci: string;
};

/** Semua simpul akhir, urut menurut id, untuk galeri akhir. */
export const DAFTAR_AKHIR: AkhirDaftar[] = Object.entries(NASKAH.nodes)
  .filter(([, n]) => n.pilihan.length === 0)
  .map(([id, n]) => ({
    id,
    bab: n.bab,
    judul: n.judul.replace(/^Tamat:\s*/, ""),
    petunjuk: n.petunjuk ?? "",
    petunjukRinci: n.petunjukRinci ?? "",
  }))
  .sort((a, b) => a.id.localeCompare(b.id));

export function ambilNode(id: string | null | undefined): BabNode | null {
  if (!id) return null;
  return NASKAH.nodes[id] ?? null;
}

export function hitungNyawa(sekarang: number, berikut: BabNode, pilihan: Pilihan): number {
  const dasar = Math.min(sekarang, berikut.status.nyawa);
  return Math.max(0, dasar + (pilihan.nyawa ?? 0));
}

/** Barang yang dibawa setelah memasuki simpul berikut. */
export function gabungBarang(sekarang: string[], berikut: BabNode): string[] {
  const hasil = [...sekarang];
  for (const b of berikut.status.barang) {
    if (!hasil.includes(b)) hasil.push(b);
  }
  for (const b of berikut.lepas ?? []) {
    const i = hasil.indexOf(b);
    if (i >= 0) hasil.splice(i, 1);
  }
  return hasil;
}

export function penuhiSyarat(barang: string[], syarat?: string[]): boolean {
  return !syarat || syarat.every((s) => barang.includes(s));
}

export function kekuranganSyarat(barang: string[], syarat?: string[]): string[] {
  return (syarat ?? []).filter((s) => !barang.includes(s));
}

/** Kalimat pembuka untuk simpul ini bila pemain datang dari simpul `dari`. */
export function kalimatKedatangan(
  node: BabNode,
  dari: string | null | undefined,
): string | null {
  if (!dari) return null;
  return node.kedatangan?.find((k) => k.dari === dari)?.teks ?? null;
}

/** Susun teks cerita: pakai versi nyawa rendah, lalu isi {bukti} dengan kalimat yang cocok. */
export function susunCerita(node: BabNode, barang: string[], nyawaRendah: boolean): string {
  const dasar = nyawaRendah && node.ceritaRendah ? node.ceritaRendah : node.cerita;
  if (!dasar.includes("{bukti}")) return dasar;
  const kalimat = (node.kalimatBukti ?? [])
    .filter((k) => penuhiSyarat(barang, k.barang))
    .map((k) => k.teks);
  return dasar.replace("{bukti}", kalimat.join(" ")).replace(/\s{2,}/g, " ").trim();
}

export function salinStatus(s: Status): Status {
  return {
    nyawa: s.nyawa,
    petunjuk: [...s.petunjuk],
    barang: [...s.barang],
    lokasi: s.lokasi,
  };
}

export type Suasana = "tenang" | "tegang" | "malam" | "darurat";

export type Ilustrasi = {
  src: string;
  alt: string;
  suasana: Suasana;
};

/** Cukilan kayu menurut lokasi simpul. Urutan penting: lokasi khusus lebih dulu. */
const CUKILAN_LOKASI: { cocok: RegExp; src: string; alt: string }[] = [
  {
    cocok: /paseban agung/i,
    src: "/cukilan/paseban-agung.webp",
    alt: "Cukilan kayu paseban agung dengan singgasana, tirai ukir, dan deretan lampu minyak.",
  },
  {
    cocok: /paseban/i,
    src: "/cukilan/paseban.webp",
    alt: "Cukilan kayu pendapa paseban dengan pohon beringin dan tombak pengawal.",
  },
  {
    cocok: /bale catatan/i,
    src: "/cukilan/bale-catatan.webp",
    alt: "Cukilan kayu ruang bale catatan dengan rak lontar dan satu pelita.",
  },
  {
    cocok: /pasar|gang/i,
    src: "/cukilan/pasar.webp",
    alt: "Cukilan kayu gang pasar Trowulan dengan lampu gantung dan barang dagangan.",
  },
  {
    cocok: /sungai|muara|tanjung/i,
    src: "/cukilan/sungai.webp",
    alt: "Cukilan kayu sungai utara pada malam hari dengan dua perahu dan gudang di tepi air.",
  },
  {
    cocok: /gudang kain/i,
    src: "/cukilan/gudang-kain.webp",
    alt: "Cukilan kayu gudang kain dengan tumpukan kain upacara dan peti kayu.",
  },
  {
    cocok: /gudang/i,
    src: "/cukilan/gudang-pusaka.webp",
    alt: "Cukilan kayu pintu gudang pusaka berukir naga dengan gembok dan pelita.",
  },
  {
    cocok: /rumah adipati|pendapa/i,
    src: "/cukilan/rumah-adipati.webp",
    alt: "Cukilan kayu pendapa rumah adipati pada malam hari dengan lampu dan bayangan pengawal.",
  },
  {
    cocok: /asrama|bhayangkara/i,
    src: "/cukilan/asrama.webp",
    alt: "Cukilan kayu asrama bhayangkara dengan tombak, perisai, dan keris.",
  },
  {
    cocok: /bangsal|sumur|halaman/i,
    src: "/cukilan/halaman-beringin.webp",
    alt: "Cukilan kayu halaman dengan pohon beringin, sumur batu, dan bangsal kecil.",
  },
  {
    cocok: /gapura|tembok|trowulan/i,
    src: "/cukilan/gapura-tembok.webp",
    alt: "Cukilan kayu gapura candi bentar dan tembok bata dengan bengkel ukir kayu.",
  },
];

/** Cukilan khusus untuk suasana yang berbeda dari lokasinya. */
const CUKILAN_KHUSUS: Record<string, { src: string; alt: string }> = {
  b15e6: {
    src: "/cukilan/kebakaran-bale.webp",
    alt: "Cukilan kayu bale catatan terbakar dengan lontar beterbangan.",
  },
  b12m: {
    src: "/cukilan/keris-gang.webp",
    alt: "Cukilan kayu gang sempit pada malam hari dengan bayangan orang berkeris.",
  },
  b12k: {
    src: "/cukilan/arus-malam.webp",
    alt: "Cukilan kayu arus sungai pada malam hari dengan tangan yang tenggelam, pelita hanyut, dan penjaga berobor di tepi sungai.",
  },
  b12l: {
    src: "/cukilan/atap-retak.webp",
    alt: "Cukilan kayu atap bale catatan yang retak dengan juru tulis jatuh ke halaman batu.",
  },
  b15e5: {
    src: "/cukilan/darah-paseban.webp",
    alt: "Cukilan kayu halaman paseban agung saat hujan dengan juru tulis tergeletak dan keris di atas batu.",
  },
  b12n: {
    src: "/cukilan/dua-nama-batu.webp",
    alt: "Cukilan kayu batu hukuman dengan dua nama dipahat, perempuan dibawa penjaga, dan bhayangkara menyerahkan kuncinya.",
  },
  b12a: {
    src: "/cukilan/pataka-pulang.webp",
    alt: "Cukilan kayu pataka naga di ceruk gudang pusaka dengan pelita, dupa, dan cahaya fajar.",
  },
  b12c: {
    src: "/cukilan/naga-seberang-air.webp",
    alt: "Cukilan kayu kapal pedagang di muara fajar dengan perahu kecil membawa peti dan ukiran naga di dermaga.",
  },
  b15e8: {
    src: "/cukilan/cincin-meja-raja.webp",
    alt: "Cukilan kayu cincin bermata naga di atas lontar di meja raja, dengan tangan raja yang menimbangnya.",
  },
};

/** Suasana simpul dari teks dan nyawa: tenang, tegang, malam, atau darurat. */
export function suasanaNode(node: BabNode, nyawaRendah = false): Suasana {
  const judul = node.judul.toLowerCase();
  const teks = `${judul} ${node.cerita}`.toLowerCase();
  // "api" hanya dicek di judul agar kiasan seperti "api kecil" tidak dianggap darurat.
  const darurat = /darah|tertusuk|terbakar/.test(teks) || /\bapi\b/.test(judul);
  if (node.status.nyawa === 0 || darurat) return "darurat";
  if (nyawaRendah) return "tegang";
  if (/malam|gelap|bulan|bintang|senja|fajar/.test(teks)) return "malam";
  if (/jebakan|tuduh|bohong|rahasia|tipu|curiga|tawaran|sumpah/.test(teks)) return "tegang";
  return "tenang";
}

/** Pilih cukilan kayu yang cocok dengan lokasi dan suasana simpul. */
export function ilustrasiNode(
  node: BabNode,
  nyawaRendah = false,
  id?: string | null,
): Ilustrasi {
  const khusus = id ? CUKILAN_KHUSUS[id] : undefined;
  const lokasi = node.status.lokasi ?? "";
  const cocok = CUKILAN_LOKASI.find((i) => i.cocok.test(lokasi)) ?? CUKILAN_LOKASI[CUKILAN_LOKASI.length - 1];
  const pilih = khusus ?? cocok;
  return { src: pilih.src, alt: pilih.alt, suasana: suasanaNode(node, nyawaRendah) };
}
