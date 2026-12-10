"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  LATAR,
  NODE_AWAL,
  ambilNode,
  salinStatus,
  type BabNode,
  type Pilihan,
  type Status,
} from "@/lib/naskah";

type RiwayatButir = {
  bab: number;
  judul: string;
  pilihan: string;
};

type Akhir = {
  judul: string;
  cerita: string;
  sebab: "tuntas" | "nyawa";
  bab: number;
};

type Simpanan = {
  versi: 1;
  nodeId: string | null;
  node: BabNode;
  status: Status;
  riwayat: RiwayatButir[];
  akhir: Akhir | null;
};

const KUNCI_SIMPAN = "pataka-naga-amawabhumi-v1";

const kosong = (daftar: string[]) => daftar.length === 0;

function salinNode(node: BabNode): BabNode {
  return {
    bab: node.bab,
    judul: node.judul,
    cerita: node.cerita,
    status: salinStatus(node.status),
    pilihan: node.pilihan.map((p) => ({ ...p })),
  };
}

function akhirDari(node: BabNode): Akhir {
  return {
    judul: node.judul,
    cerita: node.cerita,
    sebab: node.status.nyawa <= 0 ? "nyawa" : "tuntas",
    bab: node.bab,
  };
}

export default function Permainan() {
  const [tahap, setTahap] = useState<"pembuka" | "cerita" | "akhir">("pembuka");
  const [node, setNode] = useState<BabNode | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({
    nyawa: 3,
    petunjuk: [],
    barang: [],
    lokasi: "Trowulan",
  });
  const [riwayat, setRiwayat] = useState<RiwayatButir[]>([]);
  const [akhir, setAkhir] = useState<Akhir | null>(null);
  const [bukaRiwayat, setBukaRiwayat] = useState(false);
  const [siap, setSiap] = useState(false);

  const panggungRef = useRef<HTMLDivElement | null>(null);
  const sudahTampil = useRef(false);

  /* ---------- simpan & pulihkan ---------- */

  useEffect(() => {
    try {
      const mentah = window.localStorage.getItem(KUNCI_SIMPAN);
      if (!mentah) return;
      const simpan = JSON.parse(mentah) as Simpanan;
      if (!simpan || simpan.versi !== 1 || !simpan.node) return;

      const simpul = ambilNode(simpan.nodeId) ?? simpan.node;
      setNode(salinNode(simpul));
      setNodeId(simpan.nodeId);
      setStatus(salinStatus(simpul.status));
      setRiwayat(Array.isArray(simpan.riwayat) ? simpan.riwayat : []);

      // Node akhir (pilihan kosong) selalu membuka layar penutup.
      if (simpul.pilihan.length === 0) {
        setAkhir(simpan.akhir ?? akhirDari(simpul));
        setTahap("akhir");
      } else {
        setTahap("cerita");
      }
    } catch {
      // simpanan rusak: mulai dari pembuka
    } finally {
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
    if (!siap || tahap === "pembuka" || !node) return;
    simpan({
      versi: 1,
      nodeId,
      node,
      status,
      riwayat,
      akhir: tahap === "akhir" ? akhir : null,
    });
  }, [siap, tahap, node, nodeId, status, riwayat, akhir, simpan]);

  /* ---------- gulir ke atas ---------- */

  useEffect(() => {
    if (!sudahTampil.current) {
      sudahTampil.current = true;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [node?.bab, node?.judul, tahap]);

  /* ---------- alur ---------- */

  const mulai = () => {
    const awal = ambilNode(NODE_AWAL);
    if (!awal) return;
    simpan(null);
    setNode(salinNode(awal));
    setNodeId(NODE_AWAL);
    setStatus(salinStatus(awal.status));
    setRiwayat([]);
    setAkhir(null);
    setTahap("cerita");
  };

  const ulang = () => {
    if (!window.confirm("Ulangi cerita dari awal? Semua pilihan tersimpan akan hilang.")) return;
    mulai();
  };

  const pilih = (p: Pilihan) => {
    if (!node) return;

    const riwayatBaru: RiwayatButir[] = [
      ...riwayat,
      { bab: node.bab, judul: node.judul, pilihan: p.teks },
    ];

    const berikut = ambilNode(p.next);
    if (!berikut) return;

    setNode(salinNode(berikut));
    setNodeId(p.next);
    setStatus(salinStatus(berikut.status));
    setRiwayat(riwayatBaru);

    if (berikut.pilihan.length === 0) {
      setAkhir(akhirDari(berikut));
      setTahap("akhir");
    }
  };

  /* ---------- tampilan ---------- */

  if (!siap) {
    return (
      <div className="pembuka">
        <p className="catatan-kecil" style={{ color: "#d8c39c" }}>
          Menyiapkan gedhong pusaka…
        </p>
      </div>
    );
  }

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
            Senja itu pataka pusaka hilang dari gedhong yang terkunci dari dalam. Kamu, juru
            tulis keraton, memegang lentera dan surat tugas. Tiga orang memegang kunci. Malam ini
            kamu harus memilih: mengejar bukti, atau kehilangan jejak.
          </p>
          <button className="tombol-utama" type="button" onClick={mulai}>
            Mulai
          </button>
          <p className="catatan-kecil">
            Cerita bercabang · 10 bab · tiga akhir yang berbeda
          </p>
        </div>
      </main>
    );
  }

  if (tahap === "akhir" && akhir) {
    const judulPenutup = akhir.sebab === "nyawa" ? "Napasmu Habis" : "Kasus Ditutup";

    const catatanPenutup =
      akhir.sebab === "nyawa"
        ? "Tenagamu habis sebelum kebenaran terbuka. Pataka itu masih hilang, dan malam menutup jejaknya."
        : "Penyelidikan sampai di ujungnya. Lembaran terakhir catatanmu ditutup dengan cap keraton.";

    return (
      <div className="penutup">
        <div className="penutup-kartu">
          <p className="songket">Lembaran Terakhir</p>
          <h2>{judulPenutup}</h2>
          <p className="cerita" style={{ marginTop: 14 }}>
            {akhir.cerita}
          </p>
          <p className="catatan-kecil" style={{ marginTop: 18 }}>
            {catatanPenutup}
          </p>

          <div className="ringkasan">
            <div className="ringkasan-baris">
              <strong>Bab akhir</strong>
              <span>
                Bab {akhir.bab} — {akhir.judul}
              </span>
            </div>
            <div className="ringkasan-baris">
              <strong>Nyawa</strong>
              <span>{status.nyawa} dari 3</span>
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
          </div>

          <div className="aksi-penutup">
            <button className="tombol-utama" type="button" onClick={mulai} style={{ marginTop: 0 }}>
              Main Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bingkai">
      <header className="kepala">
        <p className="kepala-judul">Pataka Sang Hyang Naga Amawabhumi</p>
        <div className="kepala-aksi">
          <button className="tombol-kecil" type="button" onClick={ulang}>
            Ulangi dari awal
          </button>
        </div>
      </header>

      <div className="grid">
        <aside className="panel" aria-label="Status pemain">
          <div className="panel-bagian">
            <p className="label">Nyawa</p>
            <div className="nyawa-baris">
              <span className="nyawa-angka">{status.nyawa} / 3</span>
              <span className="nyawa-pip" aria-hidden="true">
                {[0, 1, 2].map((i) => (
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
            <p className="label">Barang</p>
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

        <main className="panggung" ref={panggungRef}>
          <p className="bab-nomor">Bab {node.bab}</p>
          <h2 className="judul-bab">{node.judul}</h2>
          <p className="cerita">{node.cerita}</p>

          <div className="tombol-pilihan">
            {node.pilihan.map((p) => (
              <button key={p.id} className="pilih" type="button" onClick={() => pilih(p)}>
                <span className="pilih-id" aria-hidden="true">
                  {p.id}
                </span>
                <span className="pilih-teks">{p.teks}</span>
              </button>
            ))}
          </div>

          <p className="catatan-nyawa">
            Nyawa hanya berkurang bila tindakanmu berisiko dan gagal. Bila nyawa habis,
            penyelidikan berakhir.
          </p>
        </main>
      </div>
    </div>
  );
}
