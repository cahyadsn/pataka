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
