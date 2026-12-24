"use client";

import { useEffect, useRef } from "react";

import { DAFTAR_AKHIR, NASKAH } from "@/lib/naskah";

type Props = {
  ditemukan: string[];
  dikunjungi: string[];
  onTutup: () => void;
  onHapus: () => void;
  onHapusKunjungan: () => void;
};

const FOKUS_BISA = [
  "button:not(:disabled)",
  "a[href]",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const SEMUA_SIMPUL = Object.entries(NASKAH.nodes)
  .map(([id, n]) => ({ id, bab: n.bab, judul: n.judul }))
  .sort((a, b) => a.bab - b.bab || a.id.localeCompare(b.id));

const BAB_PETA = [...new Set(SEMUA_SIMPUL.map((s) => s.bab))]
  .sort((a, b) => a - b)
  .map((bab) => ({
    bab,
    simpul: SEMUA_SIMPUL.filter((s) => s.bab === bab),
  }));

export default function Galeri({
  ditemukan,
  dikunjungi,
  onTutup,
  onHapus,
  onHapusKunjungan,
}: Props) {
  const tombolRef = useRef<HTMLButtonElement | null>(null);
  const kartuRef = useRef<HTMLDivElement | null>(null);
  const onTutupRef = useRef(onTutup);

  useEffect(() => {
    onTutupRef.current = onTutup;
  }, [onTutup]);

  useEffect(() => {
    const pembuka = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    tombolRef.current?.focus();

    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onTutupRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      const kartu = kartuRef.current;
      if (!kartu) return;
      const bisa = Array.from(kartu.querySelectorAll<HTMLElement>(FOKUS_BISA)).filter(
        (el) => el.tabIndex !== -1 && el.offsetParent !== null,
      );
      if (bisa.length === 0) return;

      const pertama = bisa[0];
      const terakhir = bisa[bisa.length - 1];
      const aktif = document.activeElement;
      const diLuar = !kartu.contains(aktif);

      if (e.shiftKey) {
        if (diLuar || aktif === pertama) {
          e.preventDefault();
          terakhir.focus();
        }
      } else if (diLuar || aktif === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    };

    window.addEventListener("keydown", tekan);
    return () => {
      window.removeEventListener("keydown", tekan);
      if (pembuka && document.contains(pembuka)) pembuka.focus();
    };
  }, []);

  const jumlah = DAFTAR_AKHIR.filter((a) => ditemukan.includes(a.id)).length;
  const dikunjungiSet = new Set(dikunjungi);
  const babDikunjungi = new Set(
    SEMUA_SIMPUL.filter((s) => dikunjungiSet.has(s.id)).map((s) => s.bab),
  );
  const jumlahKunjungan = SEMUA_SIMPUL.filter((s) => dikunjungiSet.has(s.id)).length;

  const hapus = () => {
    if (jumlah === 0) return;
    if (
      !window.confirm(
        "Hapus semua akhir yang sudah ditemukan? Daftar ini tidak bisa dikembalikan.",
      )
    )
      return;
    onHapus();
    // Tombol ini menjadi nonaktif setelah daftar kosong; pindahkan fokus ke Tutup.
    tombolRef.current?.focus();
  };

  const hapusKunjungan = () => {
    if (jumlahKunjungan === 0) return;
    if (
      !window.confirm(
        "Hapus semua simpul yang pernah dikunjungi? Peta capaian dan petunjuk rinci akan hilang.",
      )
    )
      return;
    onHapusKunjungan();
    tombolRef.current?.focus();
  };

  return (
    <div className="galeri-latar" onClick={onTutup}>
      <div
        className="galeri-kartu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="galeri-judul"
        ref={kartuRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="galeri-kepala">
          <div>
            <p className="songket">Lembaran Terkumpul</p>
            <h2 id="galeri-judul">Galeri Akhir</h2>
            <p className="galeri-hitungan">
              {jumlah} dari {DAFTAR_AKHIR.length} akhir ditemukan
            </p>
            <p className="galeri-petunjuk-atas">
              Petunjuk rinci untuk akhir di bab yang sudah pernah kamu masuki muncul di
              bawah petunjuk pertama.
            </p>
          </div>
          <button className="galeri-tutup" type="button" onClick={onTutup} ref={tombolRef}>
            Tutup
          </button>
        </div>

        <ol className="galeri-daftar">
          {DAFTAR_AKHIR.map((a, i) => {
            const terbuka = ditemukan.includes(a.id);
            return (
              <li className={`galeri-butir${terbuka ? "" : " belum"}`} key={a.id}>
                <span className="galeri-no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="galeri-isi">
                  <span className="galeri-nama">{terbuka ? a.judul : "Belum ditemukan"}</span>
                  {!terbuka && (
                    <>
                      <span className="galeri-petunjuk">{a.petunjuk}</span>
                      {babDikunjungi.has(a.bab) && a.petunjukRinci ? (
                        <span className="galeri-petunjuk galeri-petunjuk-rinci">
                          <strong>Petunjuk rinci:</strong> {a.petunjukRinci}
                        </span>
                      ) : null}
                    </>
                  )}
                </span>
                <span className="galeri-bab">Bab {a.bab}</span>
              </li>
            );
          })}
        </ol>

        <section className="peta-capaian" aria-labelledby="peta-capaian-judul">
          <div className="peta-capaian-kepala">
            <div>
              <p className="songket">Jejak Langkah</p>
              <h3 id="peta-capaian-judul">Peta Capaian Simpul</h3>
            </div>
            <p className="peta-capaian-hitungan">
              {jumlahKunjungan} dari {SEMUA_SIMPUL.length} simpul pernah dikunjungi
            </p>
          </div>
          <p className="galeri-petunjuk peta-capaian-catatan">
            Simpul yang sudah pernah kamu kunjungi ditandai judulnya. Simpul lain tetap
            tanpa judul agar cabang yang belum dicoba tidak terbuka.
          </p>
          <div className="peta-bab-daftar">
            {BAB_PETA.map(({ bab, simpul }) => {
              const jumlahBab = simpul.filter((s) => dikunjungiSet.has(s.id)).length;
              return (
                <div className="peta-bab" key={bab}>
                  <p className="peta-bab-kepala">
                    <span>Bab {bab}</span>
                    <span>
                      {jumlahBab}/{simpul.length} simpul
                    </span>
                  </p>
                  <ul className="peta-simpul">
                    {simpul.map((s) => {
                      const sudah = dikunjungiSet.has(s.id);
                      return (
                        <li key={s.id} className={`peta-butir${sudah ? " sudah" : ""}`}>
                          <span className="peta-tanda" aria-hidden="true">
                            {sudah ? "✓" : "○"}
                          </span>
                          <span>{sudah ? s.judul : "Belum dikunjungi"}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <div className="galeri-kaki">
          <p className="catatan-kecil">
            Akhir yang sudah kamu capai dan simpul yang pernah dikunjungi tercatat di peramban
            ini. Tiap akhir yang belum ditemukan memuat petunjuk bab dan pilihan yang perlu
            dicoba.
          </p>
          <div className="galeri-hapus-aksi">
            <button
              className="galeri-hapus"
              type="button"
              onClick={hapus}
              disabled={jumlah === 0}
            >
              Hapus galeri
            </button>
            <button
              className="galeri-hapus"
              type="button"
              onClick={hapusKunjungan}
              disabled={jumlahKunjungan === 0}
            >
              Hapus peta kunjungan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
