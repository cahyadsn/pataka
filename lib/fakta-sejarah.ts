import data from "@/data/fakta-sejarah.json";

export type FaktaSejarah = {
  judul: string;
  isi: string;
};

export type Istilah = {
  istilah: string;
  arti: string;
};

export type Referensi = {
  judul: string;
  penerbit: string;
  url: string;
  catatan: string;
};

export type LembarFakta = {
  fakta: FaktaSejarah[];
  istilah: Istilah[];
  referensi: Referensi[];
};

export const LEMBAR_FAKTA = data as LembarFakta;
