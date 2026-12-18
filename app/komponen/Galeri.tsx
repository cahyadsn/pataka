"use client";

import { useEffect, useRef } from "react";

import { DAFTAR_AKHIR } from "@/lib/naskah";

type Props = {
  ditemukan: string[];
  onTutup: () => void;
  onHapus: () => void;
};

const FOKUS_BISA = [
  "button:not(:disabled)",
  "a[href]",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export default function Galeri({ ditemukan, onTutup, onHapus }: Props) {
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
                  {!terbuka && <span className="galeri-petunjuk">{a.petunjuk}</span>}
                </span>
                <span className="galeri-bab">Bab {a.bab}</span>
              </li>
            );
          })}
        </ol>

        <div className="galeri-kaki">
          <p className="catatan-kecil">
            Akhir yang sudah kamu capai tercatat di peramban ini. Tiap akhir yang belum
            ditemukan memuat petunjuk bab dan pilihan yang perlu dicoba.
          </p>
          <button
            className="galeri-hapus"
            type="button"
            onClick={hapus}
            disabled={jumlah === 0}
          >
            Hapus galeri
          </button>
        </div>
      </div>
    </div>
  );
}
