"use client";

import { useEffect, useRef } from "react";

import { DAFTAR_AKHIR } from "@/lib/naskah";

type Props = {
  ditemukan: string[];
  onTutup: () => void;
};

export default function Galeri({ ditemukan, onTutup }: Props) {
  const tombolRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    tombolRef.current?.focus();

    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [onTutup]);

  const jumlah = DAFTAR_AKHIR.filter((a) => ditemukan.includes(a.id)).length;

  return (
    <div className="galeri-latar" onClick={onTutup}>
      <div
        className="galeri-kartu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="galeri-judul"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="galeri-kepala">
          <div>
            <p className="songket">Lembaran Terkumpul</p>
            <h2 id="galeri-judul">Galeri Akhir</h2>
            <p className="galeri-hitungan">
              {jumlah} dari {DAFTAR_AKHIR.length} akhir ditemukan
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
                <span className="galeri-nama">{terbuka ? a.judul : "Belum ditemukan"}</span>
                <span className="galeri-bab">Bab {a.bab}</span>
              </li>
            );
          })}
        </ol>

        <p className="catatan-kecil" style={{ marginTop: 20 }}>
          Akhir yang sudah kamu capai tercatat di peramban ini. Ulangi cerita dengan pilihan
          berbeda untuk membuka sisanya.
        </p>
      </div>
    </div>
  );
}
