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
export const JUDUL = NASKAH.judul;
export const LATAR = NASKAH.latar;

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

export function gabungStatus(awal: Status, baru: Partial<Status> | undefined): Status {
  if (!baru) return salinStatus(awal);
  const nyawa =
    typeof baru.nyawa === "number" && Number.isFinite(baru.nyawa)
      ? Math.max(0, Math.min(3, Math.round(baru.nyawa)))
      : awal.nyawa;

  const bersih = (daftar: unknown): string[] =>
    Array.isArray(daftar)
      ? daftar.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : [];

  return {
    nyawa,
    petunjuk: baru.petunjuk ? bersih(baru.petunjuk) : [...awal.petunjuk],
    barang: baru.barang ? bersih(baru.barang) : [...awal.barang],
    lokasi:
      typeof baru.lokasi === "string" && baru.lokasi.trim().length > 0
        ? baru.lokasi
        : awal.lokasi,
  };
}
