export type Pilihan = {
  id: string;
  teks: string;
  next: string | null;
};

export type Status = {
  nyawa: number;
  petunjuk: string[];
  barang: string[];
  lokasi: string;
};

export type BabNode = {
  bab: number;
  judul: string;
  cerita: string;
  status: Status;
  pilihan: Pilihan[];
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

export function ambilNode(id: string | null | undefined): BabNode | null {
  if (!id) return null;
  return NASKAH.nodes[id] ?? null;
}

export function salinStatus(s: Status): Status {
  return {
    nyawa: s.nyawa,
    petunjuk: [...s.petunjuk],
    barang: [...s.barang],
    lokasi: s.lokasi,
  };
}
