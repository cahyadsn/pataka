"use client";

import { useEffect, useRef } from "react";

import { LEMBAR_FAKTA } from "@/lib/fakta-sejarah";

type Props = {
  onTutup: () => void;
};

const FOKUS_BISA = [
  "button:not(:disabled)",
  "a[href]",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export default function FaktaSejarah({ onTutup }: Props) {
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

  return (
    <div className="galeri-latar" onClick={onTutup}>
      <div
        className="galeri-kartu fakta-kartu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fakta-judul"
        ref={kartuRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="galeri-kepala">
          <div>
            <p className="songket">Latar Sejarah</p>
            <h2 id="fakta-judul">Fakta Sejarah, Referensi, dan Istilah</h2>
          </div>
          <button className="galeri-tutup" type="button" onClick={onTutup} ref={tombolRef}>
            Tutup
          </button>
        </div>

        <p className="fakta-pengantar">
          Cerita ini memakai latar Trowulan dan Majapahit abad ke-14. Bagian ini memuat
          keterangan sejarah, daftar istilah dalam cerita, dan tautan sumber rujukan.
        </p>

        <section className="fakta-bagian" aria-labelledby="judul-fakta-sejarah">
          <h3 id="judul-fakta-sejarah">Fakta Sejarah</h3>
          <div className="fakta-daftar">
            {LEMBAR_FAKTA.fakta.map((f) => (
              <article className="fakta-butir" key={f.judul}>
                <h4>{f.judul}</h4>
                <p>{f.isi}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="fakta-bagian" aria-labelledby="judul-istilah">
          <h3 id="judul-istilah">Istilah dalam Cerita</h3>
          <dl className="istilah-daftar">
            {LEMBAR_FAKTA.istilah.map((i) => (
              <div className="istilah-butir" key={i.istilah}>
                <dt>{i.istilah}</dt>
                <dd>{i.arti}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="fakta-bagian" aria-labelledby="judul-referensi">
          <h3 id="judul-referensi">Referensi dan Data</h3>
          <ul className="referensi-daftar">
            {LEMBAR_FAKTA.referensi.map((r) => (
              <li className="referensi-butir" key={r.url}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.judul}
                </a>
                <span className="referensi-penerbit">{r.penerbit}</span>
                <span className="referensi-catatan">{r.catatan}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="galeri-kaki">
          <p className="catatan-kecil">
            Semua tautan referensi membuka halaman baru. Periksa kembali sumber bila kamu
            memakai keterangan ini untuk tugas atau tulisan.
          </p>
        </div>
      </div>
    </div>
  );
}
