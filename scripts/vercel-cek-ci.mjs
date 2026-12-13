// Gerbang deploy Vercel.
// Vercel menjalankan skrip ini sebagai "Ignored Build Step":
//   keluar 0  -> build dilewati
//   keluar 1  -> build dilanjutkan
// Produksi hanya dibangun bila cek CI untuk commit ini lulus.
//
// Butuh variabel lingkungan GITHUB_CEK_TOKEN di Vercel
// (token GitHub dengan izin "Checks: read" untuk repo ini).

const REPO = "cahyadsn/pataka";
const NAMA_CEK = "cek-dan-build";
const API = process.env.GITHUB_API_URL || "https://api.github.com";

const sha = process.env.VERCEL_GIT_COMMIT_SHA || "";
const lingkungan = process.env.VERCEL_ENV || "";
const pesan = process.env.VERCEL_GIT_COMMIT_MESSAGE || "";
const token = process.env.GITHUB_CEK_TOKEN || "";

const batasDetik = Number(process.env.CEK_BATAS_DETIK || 600);
const jedaDetik = Number(process.env.CEK_JEDA_DETIK || 15);

function bangun(sebab) {
  console.log(`LANJUT build: ${sebab}`);
  process.exit(1);
}

function lewati(sebab) {
  console.log(`LEWATI build: ${sebab}`);
  process.exit(0);
}

function tidur(detik) {
  return new Promise((selesai) => setTimeout(selesai, detik * 1000));
}

async function ambilCek() {
  const url = `${API}/repos/${REPO}/commits/${sha}/check-runs?per_page=100`;
  const jawab = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pataka-vercel-cek-ci",
    },
  });

  if (!jawab.ok) {
    throw new Error(`GitHub membalas ${jawab.status}`);
  }

  const data = await jawab.json();
  const daftar = (data.check_runs || []).filter((c) => c.name === NAMA_CEK);
  if (daftar.length === 0) return null;

  daftar.sort((a, b) => {
    const wa = a.started_at || a.created_at || "";
    const wb = b.started_at || b.created_at || "";
    return wa < wb ? 1 : wa > wb ? -1 : 0;
  });
  return daftar[0];
}

async function main() {
  if (lingkungan !== "production") {
    bangun(`lingkungan "${lingkungan || "tidak diketahui"}", bukan produksi`);
  }

  if (!sha) {
    bangun("VERCEL_GIT_COMMIT_SHA tidak ada, tidak ada yang bisa dicek");
  }

  if (pesan.includes("[deploy-langsung]")) {
    bangun("commit meminta deploy langsung lewat penanda [deploy-langsung]");
  }

  if (!token) {
    console.log(" ");
    console.log("##########################################################");
    console.log("PERINGATAN: GITHUB_CEK_TOKEN belum diatur di Vercel.");
    console.log("Status CI tidak bisa diperiksa, jadi gerbang deploy TIDAK aktif.");
    console.log("Build produksi tetap jalan. Hasil CI tidak diperiksa.");
    console.log("Tambahkan GITHUB_CEK_TOKEN di Vercel untuk mengaktifkan gerbang.");
    console.log("##########################################################");
    console.log(" ");
    bangun("GITHUB_CEK_TOKEN belum ada, build jalan tanpa gerbang CI");
  }

  const selesai = Date.now() + batasDetik * 1000;
  let galatTerakhir = "";

  while (Date.now() < selesai) {
    let cek;
    try {
      cek = await ambilCek();
      galatTerakhir = "";
    } catch (galat) {
      galatTerakhir = galat.message;
      await tidur(jedaDetik);
      continue;
    }

    if (cek && cek.status === "completed") {
      if (cek.conclusion === "success") {
        bangun(`CI "${NAMA_CEK}" lulus untuk commit ${sha.slice(0, 7)}`);
      }
      lewati(`CI "${NAMA_CEK}" berakhir "${cek.conclusion}" untuk commit ${sha.slice(0, 7)}`);
    }

    await tidur(jedaDetik);
  }

  const tambahan = galatTerakhir ? ` (galat terakhir: ${galatTerakhir})` : "";
  lewati(`CI belum lulus dalam ${batasDetik} detik${tambahan}`);
}

main().catch((galat) => {
  lewati(`skrip gagal: ${galat.message}`);
});
