"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import FaktaSejarah from "@/app/komponen/FaktaSejarah";
import Galeri from "@/app/komponen/Galeri";
import {
  DAFTAR_AKHIR,
  LATAR,
  NASKAH,
  NODE_AWAL,
  NYAWA_MAKS,
  ambilNode,
  gabungBarang,
  hitungNyawa,
  ilustrasiNode,
  kalimatKedatangan,
  kekuranganSyarat,
  penuhiSyarat,
  salinStatus,
  susunCerita,
  type BabNode,
  type Pilihan,
} from "@/lib/naskah";

type RiwayatButir = {
  bab: number;
  judul: string;
  pilihan: string;
};

type Akhir = {
  id?: string;
  judul: string;
  cerita: string;
  bab: number;
};

type Langkah = {
  nodeId: string | null;
  node: BabNode;
  riwayat: RiwayatButir[];
  asal?: string | null;
};

type Simpanan = {
  versi: 1;
  nodeId: string | null;
  node: BabNode;
  riwayat: RiwayatButir[];
  akhir: Akhir | null;
  sebelum?: Langkah[];
  asal?: string | null;
};

type Baca = {
  ukuran: "normal" | "besar" | "sangat-besar";
  jarak: "normal" | "renggang";
};

const BACA_BAWAAN: Baca = { ukuran: "normal", jarak: "normal" };
const KUNCI_SIMPAN = "pataka-naga-amawabhumi-v1";
const KUNCI_GALERI = "pataka-naga-amawabhumi-akhir-v1";
const KUNCI_KUNJUNGAN = "pataka-naga-amawabhumi-kunjungan-v1";
const KUNCI_BACA = "pataka-naga-amawabhumi-baca-v1";

const ID_AKHIR = new Set(DAFTAR_AKHIR.map((a) => a.id));
const ID_SIMPUL = new Set(Object.keys(NASKAH.nodes));

const kosong = (daftar: string[]) => daftar.length === 0;

/** Daftar akhir yang pernah dicapai, disaring agar hanya id yang sah. */
function bacaGaleri(): string[] {
  try {
    const mentah = window.localStorage.getItem(KUNCI_GALERI);
    if (!mentah) return [];
    const isi = JSON.parse(mentah);
    if (!Array.isArray(isi)) return [];
    return isi.filter((id): id is string => typeof id === "string" && ID_AKHIR.has(id));
  } catch {
    return [];
  }
}

function simpanGaleri(daftar: string[]) {
  try {
    window.localStorage.setItem(KUNCI_GALERI, JSON.stringify(daftar));
  } catch {
    // localStorage penuh atau diblokir: galeri tetap jalan di sesi ini
  }
}

/** Daftar simpul yang pernah dikunjungi, disaring agar hanya id yang sah. */
function bacaKunjungan(): string[] {
  try {
    const mentah = window.localStorage.getItem(KUNCI_KUNJUNGAN);
    if (!mentah) return [];
    const isi = JSON.parse(mentah);
    if (!Array.isArray(isi)) return [];
    return isi.filter((id): id is string => typeof id === "string" && ID_SIMPUL.has(id));
  } catch {
    return [];
  }
}

function simpanKunjungan(daftar: string[]) {
  try {
    window.localStorage.setItem(KUNCI_KUNJUNGAN, JSON.stringify(daftar));
  } catch {
    // localStorage penuh atau diblokir: peta tetap jalan di sesi ini
  }
}

/** Pengaturan tampilan baca, disaring agar hanya nilai yang sah. */
function bacaBaca(): Baca {
  try {
    const mentah = window.localStorage.getItem(KUNCI_BACA);
    if (!mentah) return BACA_BAWAAN;
    const isi = JSON.parse(mentah) as Partial<Baca>;
    return {
      ukuran:
        isi.ukuran === "besar" || isi.ukuran === "sangat-besar" ? isi.ukuran : "normal",
      jarak: isi.jarak === "renggang" ? "renggang" : "normal",
    };
  } catch {
    return BACA_BAWAAN;
  }
}

function simpanBaca(baca: Baca) {
  try {
    window.localStorage.setItem(KUNCI_BACA, JSON.stringify(baca));
  } catch {
    // localStorage penuh atau diblokir: pengaturan tetap jalan di sesi ini
  }
}

function salinNode(node: BabNode): BabNode {
  return {
    bab: node.bab,
    judul: node.judul,
    cerita: node.cerita,
    ceritaRendah: node.ceritaRendah,
    kalimatBukti: node.kalimatBukti?.map((k) => ({ barang: [...k.barang], teks: k.teks })),
    kedatangan: node.kedatangan?.map((k) => ({ dari: k.dari, teks: k.teks })),
    status: salinStatus(node.status),
    pilihan: node.pilihan.map((p) => ({
      ...p,
      syarat: p.syarat ? [...p.syarat] : undefined,
    })),
    lepas: node.lepas ? [...node.lepas] : undefined,
  };
}

/** Pertahankan nyawa yang lebih rendah dari simpanan, misalnya akibat pilihan berisiko. */
function gabungNyawa(salinan: BabNode, tersimpan: unknown): BabNode {
  if (tersimpan && typeof tersimpan === "object") {
    const nyawa = (tersimpan as Partial<BabNode>).status?.nyawa;
    if (typeof nyawa === "number" && Number.isInteger(nyawa)) {
      salinan.status.nyawa = Math.max(0, Math.min(salinan.status.nyawa, nyawa));
    }
  }
  return salinan;
}

/** Pertahankan barang & bukti yang sudah dibawa, bukan hanya bawaan simpul. */
function gabungBarangTersimpan(salinan: BabNode, tersimpan: unknown): BabNode {
  if (tersimpan && typeof tersimpan === "object") {
    const barang = (tersimpan as Partial<BabNode>).status?.barang;
    if (Array.isArray(barang)) {
      salinan.status.barang = barang.filter((b): b is string => typeof b === "string");
    }
  }
  return salinan;
}

function akhirDari(node: BabNode, id?: string | null): Akhir {
  return {
    id: id ?? undefined,
    judul: node.judul,
    cerita: node.cerita,
    bab: node.bab,
  };
}

/** Rapikan tumpukan langkah dari simpanan. Buang butir yang rusak atau bukan simpul cerita. */
function rapikanLangkah(mentah: unknown): Langkah[] {
  if (!Array.isArray(mentah)) return [];
  const hasil: Langkah[] = [];
  for (const butir of mentah) {
    if (!butir || typeof butir !== "object") continue;
    const x = butir as Partial<Langkah>;
    const nodeId = typeof x.nodeId === "string" ? x.nodeId : null;
    const simpul = ambilNode(nodeId) ?? x.node;
    if (!simpul) continue;
    try {
      const salinan = gabungBarangTersimpan(gabungNyawa(salinNode(simpul), x.node), x.node);
      if (salinan.pilihan.length === 0) continue;
      hasil.push({
        nodeId,
        node: salinan,
        riwayat: Array.isArray(x.riwayat) ? x.riwayat : [],
        asal: typeof x.asal === "string" && ID_SIMPUL.has(x.asal) ? x.asal : null,
      });
    } catch {
      // butir rusak: lewati
    }
  }
  return hasil;
}

export default function Permainan() {
  const [tahap, setTahap] = useState<"pembuka" | "cerita" | "akhir" | "gagal">("pembuka");
  const [node, setNode] = useState<BabNode | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [riwayat, setRiwayat] = useState<RiwayatButir[]>([]);
  const [asalId, setAsalId] = useState<string | null>(null);
  const [sebelum, setSebelum] = useState<Langkah[]>([]);
  const [akhir, setAkhir] = useState<Akhir | null>(null);
  const [bukaRiwayat, setBukaRiwayat] = useState(false);
  const [ditemukan, setDitemukan] = useState<string[]>([]);
  const [dikunjungi, setDikunjungi] = useState<string[]>([]);
  const [bukaGaleri, setBukaGaleri] = useState(false);
  const [bukaFakta, setBukaFakta] = useState(false);
  const [statusSalin, setStatusSalin] = useState<"siap" | "tersalin" | "gagal">("siap");
  const [baca, setBaca] = useState<Baca>(BACA_BAWAAN);
  const [bukaTampilan, setBukaTampilan] = useState(false);
  const [siap, setSiap] = useState(false);

  const sudahTampil = useRef(false);
  const judulRef = useRef<HTMLHeadingElement | null>(null);
  const timerSalin = useRef<number | null>(null);

  /* ---------- simpan & pulihkan ---------- */

  useEffect(() => {
    let kunjunganAwal = bacaKunjungan();
    try {
      const galeri = bacaGaleri();
      if (galeri.length) setDitemukan(galeri);
      setBaca(bacaBaca());

      const mentah = window.localStorage.getItem(KUNCI_SIMPAN);
      if (!mentah) return;
      const simpan = JSON.parse(mentah) as Simpanan;
      if (!simpan || simpan.versi !== 1 || !simpan.node) return;
      if (simpan.nodeId && ID_SIMPUL.has(simpan.nodeId) && !kunjunganAwal.includes(simpan.nodeId)) {
        kunjunganAwal = [...kunjunganAwal, simpan.nodeId];
      }

      const simpul = gabungBarangTersimpan(
        gabungNyawa(salinNode(ambilNode(simpan.nodeId) ?? simpan.node), simpan.node),
        simpan.node,
      );
      setNode(simpul);
      setNodeId(simpan.nodeId);
      const langkah = rapikanLangkah(simpan.sebelum);
      setRiwayat(Array.isArray(simpan.riwayat) ? simpan.riwayat : []);
      setSebelum(langkah);

      // Simpanan lama belum punya kolom `asal`. Pakai simpul teratas riwayat
      // langkah sebagai asal agar kalimat pembuka tetap tampil.
      let asalAwal: string | null = null;
      if (typeof simpan.asal === "string" && ID_SIMPUL.has(simpan.asal)) {
        asalAwal = simpan.asal;
      } else if (simpan.asal === undefined) {
        const teratas = langkah[langkah.length - 1]?.nodeId;
        if (typeof teratas === "string" && ID_SIMPUL.has(teratas)) asalAwal = teratas;
      }
      setAsalId(asalAwal);

      // Node akhir (pilihan kosong) selalu membuka layar penutup.
      if (simpul.pilihan.length === 0) {
        setAkhir(
          simpan.akhir
            ? { ...simpan.akhir, id: simpan.akhir.id ?? simpan.nodeId ?? undefined }
            : akhirDari(simpul, simpan.nodeId),
        );
        setTahap("akhir");
        if (simpan.nodeId && ID_AKHIR.has(simpan.nodeId)) {
          setDitemukan((lama) =>
            lama.includes(simpan.nodeId as string) ? lama : [...lama, simpan.nodeId as string],
          );
        }
      } else if (simpul.status.nyawa <= 0) {
        setTahap("gagal");
      } else {
        setTahap("cerita");
      }
    } catch {
      // simpanan rusak: mulai dari pembuka
    } finally {
      setDikunjungi(kunjunganAwal);
      setSiap(true);
    }
  }, []);

  const simpan = useCallback((data: Simpanan | null) => {
    try {
      if (!data) window.localStorage.removeItem(KUNCI_SIMPAN);
      else window.localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(data));
    } catch {
      // localStorage penuh atau diblokir: permainan tetap jalan
    }
  }, []);

  useEffect(() => {
    if (!siap) return;
    simpanGaleri(ditemukan);
  }, [siap, ditemukan]);

  useEffect(() => {
    if (!siap) return;
    simpanKunjungan(dikunjungi);
  }, [siap, dikunjungi]);

  useEffect(() => {
    if (!siap) return;
    simpanBaca(baca);
  }, [siap, baca]);

  useEffect(() => {
    document.documentElement.dataset.bacaUkuran = baca.ukuran;
    document.documentElement.dataset.bacaJarak = baca.jarak;
  }, [baca]);

  useEffect(() => {
    if (!siap || tahap === "pembuka" || !node) return;
    simpan({
      versi: 1,
      nodeId,
      node,
      riwayat,
      akhir: tahap === "akhir" ? akhir : null,
      sebelum,
      asal: asalId,
    });
  }, [siap, tahap, node, nodeId, riwayat, akhir, sebelum, simpan, asalId]);

  useEffect(() => {
    return () => {
      if (timerSalin.current !== null) window.clearTimeout(timerSalin.current);
    };
  }, []);

  /* ---------- gulir ke atas ---------- */

  useEffect(() => {
    if (!sudahTampil.current) {
      sudahTampil.current = true;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tahap === "cerita") judulRef.current?.focus({ preventScroll: true });
  }, [node?.bab, node?.judul, tahap]);

  /* ---------- alur ---------- */

  const tandaiKunjungan = useCallback((id: string | null | undefined) => {
    if (!id || !ID_SIMPUL.has(id)) return;
    setDikunjungi((lama) => (lama.includes(id) ? lama : [...lama, id]));
  }, []);

  const mulai = () => {
    const awal = ambilNode(NODE_AWAL);
    if (!awal) return;
    tandaiKunjungan(NODE_AWAL);
    simpan(null);
    setNode(salinNode(awal));
    setNodeId(NODE_AWAL);
    setAsalId(null);
    setRiwayat([]);
    setSebelum([]);
    setAkhir(null);
    setStatusSalin("siap");
    setBukaTampilan(false);
    setTahap("cerita");
  };

  const ulang = () => {
    if (!window.confirm("Ulangi cerita dari awal? Semua pilihan tersimpan akan hilang.")) return;
    mulai();
  };

  const pilih = (p: Pilihan) => {
    if (!node) return;
    if (!penuhiSyarat(node.status.barang, p.syarat)) return;

    const berikut = ambilNode(p.next);
    if (!berikut) return;

    const salinanBerikut = salinNode(berikut);
    salinanBerikut.status.nyawa = hitungNyawa(node.status.nyawa, berikut, p);
    salinanBerikut.status.barang = gabungBarang(node.status.barang, berikut);

    setSebelum((lama) => [...lama, { nodeId, node: salinNode(node), riwayat, asal: asalId ?? null }]);
    setNode(salinanBerikut);
    setNodeId(p.next);
    setAsalId(nodeId);
    tandaiKunjungan(p.next);
    setRiwayat([...riwayat, { bab: node.bab, judul: node.judul, pilihan: p.teks }]);

    if (salinanBerikut.pilihan.length === 0 && p.next) {
      setAkhir(akhirDari(salinanBerikut, p.next));
      setTahap("akhir");
      setDitemukan((lama) => (lama.includes(p.next as string) ? lama : [...lama, p.next as string]));
    } else if (salinanBerikut.status.nyawa <= 0) {
      setTahap("gagal");
    }
  };

  /* Pintasan papan ketik: angka 1-9 memilih jawaban yang tersedia. */
  useEffect(() => {
    if (tahap !== "cerita" || !node) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (bukaGaleri || bukaFakta || bukaTampilan) return;
      const sasaran = e.target as HTMLElement | null;
      if (
        sasaran &&
        (sasaran.tagName === "INPUT" ||
          sasaran.tagName === "TEXTAREA" ||
          sasaran.isContentEditable)
      ) {
        return;
      }
      if (!/^[1-9]$/.test(e.key)) return;
      const p = node.pilihan[Number(e.key) - 1];
      if (!p) return;
      if (!penuhiSyarat(node.status.barang, p.syarat)) return;
      e.preventDefault();
      pilih(p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tahap, node, bukaGaleri, bukaFakta, bukaTampilan]);

  /* ---------- tampilan ---------- */

  const kembali = () => {
    if (sebelum.length === 0) return;
    const terakhir = sebelum[sebelum.length - 1];
    setSebelum(sebelum.slice(0, -1));
    setNode(salinNode(terakhir.node));
    setNodeId(terakhir.nodeId);
    setAsalId(terakhir.asal ?? null);
    setRiwayat(terakhir.riwayat);
    setAkhir(null);
    setTahap("cerita");
  };

  const tutupGaleri = useCallback(() => setBukaGaleri(false), []);
  const tutupFakta = useCallback(() => setBukaFakta(false), []);

  if (!siap) {
    return (
      <div className="pembuka">
        <p className="catatan-kecil" style={{ color: "#d8c39c" }}>
          Menyiapkan gudang pusaka…
        </p>
      </div>
    );
  }

  const jumlahAkhir = DAFTAR_AKHIR.filter((a) => ditemukan.includes(a.id)).length;
  const belumDitemukan = DAFTAR_AKHIR.filter((a) => !ditemukan.includes(a.id));
  const babDikunjungi = new Set(
    dikunjungi
      .map((id) => ambilNode(id)?.bab)
      .filter((bab): bab is number => typeof bab === "number"),
  );
  const hapusGaleri = () => {
    setDitemukan([]);
    simpanGaleri([]);
  };
  const hapusKunjungan = () => {
    setDikunjungi([]);
    simpanKunjungan([]);
  };

  const salinRingkasan = async () => {
    if (!akhir) return;
    const nama = akhir.judul.replace(/^Tamat:\s*/, "");
    const teks = [
      `Akhir: ${nama} (Bab ${akhir.bab})`,
      `Langkah: ${riwayat.length} pilihan`,
      `Akhir ditemukan: ${jumlahAkhir} dari ${DAFTAR_AKHIR.length}`,
    ].join("\n");

    let berhasil = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(teks);
        berhasil = true;
      }
    } catch {
      berhasil = false;
    }

    if (!berhasil) {
      try {
        const area = document.createElement("textarea");
        area.value = teks;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        berhasil = document.execCommand("copy");
        area.remove();
      } catch {
        berhasil = false;
      }
    }

    setStatusSalin(berhasil ? "tersalin" : "gagal");
    if (timerSalin.current !== null) window.clearTimeout(timerSalin.current);
    timerSalin.current = window.setTimeout(() => setStatusSalin("siap"), 2400);
  };
  const ilustrasi = node ? ilustrasiNode(node, node.status.nyawa <= 2, nodeId) : null;
  const ilustrasiAkhir =
    akhir && node ? ilustrasiNode(node, node.status.nyawa <= 2, akhir.id) : null;
  const galeri = bukaGaleri ? (
    <Galeri
      ditemukan={ditemukan}
      dikunjungi={dikunjungi}
      onTutup={tutupGaleri}
      onHapus={hapusGaleri}
      onHapusKunjungan={hapusKunjungan}
    />
  ) : null;
  const fakta = bukaFakta ? <FaktaSejarah onTutup={tutupFakta} /> : null;
  const ubahBaca = (ubah: Partial<Baca>) => setBaca((lama) => ({ ...lama, ...ubah }));
  const tampilanBaca = bukaTampilan ? (
    <section className="tampilan-baca" aria-label="Pengaturan tampilan baca">
      <div className="tampilan-grup" role="group" aria-label="Ukuran huruf">
        <span className="tampilan-label">Ukuran huruf</span>
        {(
          [
            ["normal", "Normal"],
            ["besar", "Besar"],
            ["sangat-besar", "Sangat besar"],
          ] as const
        ).map(([nilai, teks]) => (
          <button
            key={nilai}
            className="tampilan-tombol"
            type="button"
            aria-pressed={baca.ukuran === nilai}
            onClick={() => ubahBaca({ ukuran: nilai })}
          >
            {teks}
          </button>
        ))}
      </div>
      <div className="tampilan-grup" role="group" aria-label="Jarak baris">
        <span className="tampilan-label">Jarak baris</span>
        {(
          [
            ["normal", "Normal"],
            ["renggang", "Renggang"],
          ] as const
        ).map(([nilai, teks]) => (
          <button
            key={nilai}
            className="tampilan-tombol"
            type="button"
            aria-pressed={baca.jarak === nilai}
            onClick={() => ubahBaca({ jarak: nilai })}
          >
            {teks}
          </button>
        ))}
      </div>
      <p className="tampilan-catatan">
        Tekan angka 1–9 di papan ketik untuk memilih jawaban yang tersedia.
      </p>
    </section>
  ) : null;

  if (tahap === "pembuka" || !node) {
    return (
      <main className="pembuka">
        <div className="pembuka-kartu">
          <p className="songket">Trowulan · Majapahit · 1350-an</p>
          <svg className="naga-cap" viewBox="0 0 220 80" aria-hidden="true" fill="none">
            <path
              d="M6 58c22 0 26-26 48-26s22 24 44 24 24-26 46-26 22 22 44 22h26"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path d="M196 44l14 8-14 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="34" cy="43" r="2.2" fill="currentColor" />
            <path d="M30 30l6 6-8 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <h1>Pataka Sang Hyang Naga Amawabhumi</h1>
          <p className="latar">{LATAR}</p>
          <p className="ringkas">
            Senja itu pataka pusaka hilang dari gudang yang terkunci dari dalam. Kamu, juru
            tulis keraton, memegang pelita dan piagem. Tiga orang memegang kunci. Malam ini
            kamu harus memilih: mengejar bukti, atau kehilangan jejak.
          </p>
          <button className="tombol-utama" type="button" onClick={mulai}>
            Mulai
          </button>
          <p className="catatan-kecil">
            Cerita bercabang · 15 bab · {DAFTAR_AKHIR.length} akhir yang berbeda
          </p>
          <div className="pembuka-tautan">
            <button className="tautan-galeri" type="button" onClick={() => setBukaGaleri(true)}>
              Galeri akhir · {jumlahAkhir} dari {DAFTAR_AKHIR.length}
            </button>
            <button className="tautan-galeri" type="button" onClick={() => setBukaFakta(true)}>
              Fakta sejarah &amp; istilah
            </button>
            <button
              className="tautan-galeri"
              type="button"
              aria-expanded={bukaTampilan}
              onClick={() => setBukaTampilan((v) => !v)}
            >
              Tampilan baca
            </button>
          </div>
          {tampilanBaca}
        </div>
        {galeri}
        {fakta}
      </main>
    );
  }

  const { status } = node;
  const pembukaAsal = kalimatKedatangan(node, asalId);

  if (tahap === "gagal") {
    return (
      <div className="penutup">
        {tampilanBaca}
        <div className="penutup-kartu">
          <p className="songket">Lembaran Terhenti</p>
          <h2>Nyawa Habis</h2>
          <p className="cerita" style={{ marginTop: 14 }}>
            Tenagamu habis di {status.lokasi}. Penyelidikan berhenti sebelum pataka kembali.
          </p>
          <p className="catatan-kecil" style={{ marginTop: 18 }}>
            Pilihan berisiko menguras nyawa. Kembali satu langkah untuk mencoba pilihan lain,
            atau ulangi dari awal.
          </p>
          <div className="aksi-penutup">
            <button
              className="tombol-utama"
              type="button"
              onClick={kembali}
              disabled={sebelum.length === 0}
              style={{ marginTop: 0 }}
            >
              Kembali satu langkah
            </button>
            <button className="tautan-galeri" type="button" onClick={ulang}>
              Ulangi dari awal
            </button>
            <button
              className="tautan-galeri"
              type="button"
              aria-expanded={bukaTampilan}
              onClick={() => setBukaTampilan((v) => !v)}
            >
              Tampilan baca
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (tahap === "akhir" && akhir) {
    return (
      <div className="penutup">
        {tampilanBaca}
        <div className="penutup-kartu">
          {ilustrasiAkhir ? (
            <figure className="cukilan" data-suasana={ilustrasiAkhir.suasana}>
              <img
                src={ilustrasiAkhir.src}
                alt={ilustrasiAkhir.alt}
                width={1392}
                height={752}
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span className="cukilan-jenis">Cukilan kayu</span>
                <span>{node.status.lokasi}</span>
              </figcaption>
            </figure>
          ) : null}
          <p className="songket">Lembaran Terakhir</p>
          <h2>Perkara Ditutup</h2>
          {pembukaAsal ? <p className="kedatangan">{pembukaAsal}</p> : null}
          <p className="cerita" style={{ marginTop: 14 }}>
            {akhir.cerita}
          </p>
          <p className="catatan-kecil" style={{ marginTop: 18 }}>
            Penyelidikan sampai di ujungnya. Lembaran terakhir catatanmu ditutup dengan meterai
            keraton.
          </p>
          {belumDitemukan.length > 0 ? (
            <section className="ringkasan-perjalanan" aria-labelledby="judul-petunjuk-akhir">
              <h3 id="judul-petunjuk-akhir">Akhir yang Belum Ditemukan</h3>
              <ul className="daftar-langkah-penutup">
                {belumDitemukan.map((a) => (
                  <li key={a.id}>
                    <span className="langkah-bab">Akhir bab {a.bab}</span>
                    <span className="langkah-pilih">{a.petunjuk}</span>
                    {babDikunjungi.has(a.bab) ? (
                      <span className="petunjuk-rinci">
                        <strong>Petunjuk rinci:</strong> {a.petunjukRinci}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="petunjuk-lanjut">
              Semua {DAFTAR_AKHIR.length} akhir sudah ditemukan.
            </p>
          )}

          <div className="ringkasan">
            <div className="ringkasan-baris">
              <strong>Bab akhir</strong>
              <span>
                Bab {akhir.bab} — {akhir.judul.replace(/^Tamat:\s*/, "")}
              </span>
            </div>
            <div className="ringkasan-baris">
              <strong>Nyawa</strong>
              <span>
                {status.nyawa} dari {NYAWA_MAKS}
              </span>
            </div>
            <div className="ringkasan-baris">
              <strong>Petunjuk</strong>
              <div>
                {kosong(status.petunjuk) ? (
                  <span className="kosong-teks">Tidak ada petunjuk tercatat.</span>
                ) : (
                  <ul>
                    {status.petunjuk.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="ringkasan-baris">
              <strong>Barang</strong>
              <span>{kosong(status.barang) ? "Tangan kosong" : status.barang.join(", ")}</span>
            </div>
            <div className="ringkasan-baris">
              <strong>Langkah</strong>
              <span>{riwayat.length} pilihan diambil</span>
            </div>
            <div className="ringkasan-baris">
              <strong>Akhir</strong>
              <span>
                {jumlahAkhir} dari {DAFTAR_AKHIR.length} ditemukan
              </span>
            </div>
          </div>

          <section className="ringkasan-perjalanan" aria-labelledby="judul-ringkasan-perjalanan">
            <h3 id="judul-ringkasan-perjalanan">Ringkasan Perjalanan</h3>
            {riwayat.length === 0 ? (
              <p className="kosong-teks">Belum ada pilihan tercatat.</p>
            ) : (
              <ol className="daftar-langkah-penutup">
                {riwayat.map((r, i) => (
                  <li key={`${r.bab}-${i}`}>
                    <span className="langkah-bab">
                      Bab {r.bab} · {r.judul}
                    </span>
                    <span className="langkah-pilih">{r.pilihan}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="aksi-penutup">
            <button className="tombol-utama" type="button" onClick={mulai} style={{ marginTop: 0 }}>
              Main Lagi
            </button>
            <button
              className="tautan-galeri"
              type="button"
              onClick={kembali}
              disabled={sebelum.length === 0}
            >
              Kembali satu langkah
            </button>
            <button className="tautan-galeri" type="button" onClick={salinRingkasan}>
              Salin ringkasan
            </button>
            <button className="tautan-galeri" type="button" onClick={() => setBukaGaleri(true)}>
              Galeri akhir
            </button>
            <button className="tautan-galeri" type="button" onClick={() => setBukaFakta(true)}>
              Fakta sejarah &amp; istilah
            </button>
            <button
              className="tautan-galeri"
              type="button"
              aria-expanded={bukaTampilan}
              onClick={() => setBukaTampilan((v) => !v)}
            >
              Tampilan baca
            </button>
            <span className="status-salin" role="status" aria-live="polite">
              {statusSalin === "tersalin"
                ? "Ringkasan perjalanan tersalin."
                : statusSalin === "gagal"
                  ? "Gagal menyalin. Salin manual dari layar."
                  : ""}
            </span>
          </div>
        </div>
        {galeri}
        {fakta}
      </div>
    );
  }

  return (
    <div className="bingkai">
      <header className="kepala">
        <p className="kepala-judul">Pataka Sang Hyang Naga Amawabhumi</p>
        <div className="kepala-aksi">
          <button className="tombol-kecil" type="button" onClick={() => setBukaGaleri(true)}>
            Galeri akhir ({jumlahAkhir}/{DAFTAR_AKHIR.length})
          </button>
          <button className="tombol-kecil" type="button" onClick={() => setBukaFakta(true)}>
            Fakta &amp; istilah
          </button>
          <button
            className="tombol-kecil"
            type="button"
            aria-expanded={bukaTampilan}
            onClick={() => setBukaTampilan((v) => !v)}
          >
            Tampilan baca
          </button>
          <button
            className="tombol-kecil"
            type="button"
            onClick={kembali}
            disabled={sebelum.length === 0}
          >
            Kembali satu langkah
          </button>
          <button className="tombol-kecil" type="button" onClick={ulang}>
            Ulangi dari awal
          </button>
        </div>
      </header>

      {tampilanBaca}

      <div className="grid">
        <aside className="panel" aria-label="Status pemain">
          <div className="panel-bagian">
            <p className="label">Nyawa</p>
            <div className="nyawa-baris">
              <span className={`nyawa-angka${status.nyawa <= 2 ? " rendah" : ""}`}>
                {status.nyawa} / {NYAWA_MAKS}
              </span>
              <span className="nyawa-pip" aria-hidden="true">
                {Array.from({ length: NYAWA_MAKS }, (_, i) => (
                  <span key={i} className={`pip ${i < status.nyawa ? "penuh" : "kosong"}`} />
                ))}
              </span>
            </div>
          </div>

          <div className="panel-bagian">
            <p className="label">Lokasi</p>
            <p className="petunjuk">{status.lokasi}</p>
          </div>

          <div className="panel-bagian">
            <p className="label">Petunjuk</p>
            {kosong(status.petunjuk) ? (
              <p className="kosong-teks">Belum ada petunjuk.</p>
            ) : (
              <ul className="daftar">
                {status.petunjuk.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel-bagian">
            <p className="label">Barang &amp; bukti</p>
            {kosong(status.barang) ? (
              <p className="kosong-teks">Tangan kosong.</p>
            ) : (
              <div className="barang">
                {status.barang.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </div>
            )}
          </div>

          <div className="panel-bagian">
            <button
              className="riwayat-tombol"
              type="button"
              aria-expanded={bukaRiwayat}
              onClick={() => setBukaRiwayat((v) => !v)}
            >
              <span>Riwayat pilihan ({riwayat.length})</span>
              <span className="panah" aria-hidden="true">
                ▾
              </span>
            </button>
            {bukaRiwayat &&
              (riwayat.length === 0 ? (
                <p className="kosong-teks" style={{ marginTop: 10 }}>
                  Belum ada pilihan.
                </p>
              ) : (
                <div className="riwayat">
                  {riwayat.map((r, i) => (
                    <div className="riwayat-butir" key={`${r.bab}-${i}`}>
                      <p className="riwayat-bab">
                        Bab {r.bab} · {r.judul}
                      </p>
                      <p className="riwayat-pilih">{r.pilihan}</p>
                    </div>
                  ))}
                </div>
              ))}
          </div>
        </aside>

        <main className="panggung">
          {ilustrasi ? (
            <figure className="cukilan" data-suasana={ilustrasi.suasana}>
              <img
                src={ilustrasi.src}
                alt={ilustrasi.alt}
                width={1392}
                height={752}
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span className="cukilan-jenis">Cukilan kayu</span>
                <span>{node.status.lokasi}</span>
              </figcaption>
            </figure>
          ) : null}
          <p className="bab-nomor">Bab {node.bab}</p>
          <h2 className="judul-bab" ref={judulRef} tabIndex={-1}>
            {node.judul}
          </h2>
          {pembukaAsal ? <p className="kedatangan">{pembukaAsal}</p> : null}
          <p className="cerita">
            {susunCerita(node, status.barang, status.nyawa <= 2)}
          </p>

          {status.nyawa <= 2 && (
            <p className="peringatan-nyawa" role="status">
              Nyawa tinggal {status.nyawa}. Pilihan berisiko bisa mengakhiri penyelidikan.
            </p>
          )}

          <div className="tombol-pilihan">
            {node.pilihan.map((p, i) => {
              const kurang = kekuranganSyarat(status.barang, p.syarat);
              const terkunci = kurang.length > 0;
              return (
                <button
                  key={p.id}
                  className={`pilih${terkunci ? " terkunci" : ""}`}
                  type="button"
                  onClick={() => pilih(p)}
                  disabled={terkunci}
                  aria-keyshortcuts={String(i + 1)}
                >
                  <span className="pilih-id" aria-hidden="true">
                    {p.id}
                  </span>
                  <span className="pilih-teks">
                    {p.teks}
                    {p.syarat?.length ? (
                      <span className={`pilih-syarat${terkunci ? " kurang" : ""}`}>
                        {terkunci
                          ? `Butuh bukti: ${kurang.join(", ")}.${p.petunjukSyarat ? ` ${p.petunjukSyarat}` : ""}`
                          : `Syarat bukti: ${p.syarat.join(", ")}`}
                      </span>
                    ) : null}
                  </span>
                  {p.nyawa ? (
                    <span className="pilih-risiko">Nyawa −{Math.abs(p.nyawa)}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <p className="catatan-nyawa">
            Pilihan bertanda Nyawa −1 berisiko. Pilihan bertanda Butuh bukti memerlukan barang
            tertentu. Bila nyawa habis, penyelidikan berakhir. Tekan angka 1–9 di papan ketik
            untuk memilih jawaban yang tersedia.
          </p>
        </main>
      </div>
      {galeri}
      {fakta}
    </div>
  );
}
