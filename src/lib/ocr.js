/** Jembatan tipis ke Tesseract.js: satu worker dipakai ulang, aset di-host sendiri. */

const STAGE_LABEL = {
  "loading tesseract core": "Menyiapkan mesin OCR…",
  "loaded tesseract core": "Mesin OCR siap…",
  "initializing tesseract": "Menyalakan mesin…",
  "initialized tesseract": "Mesin menyala…",
  "loading language traineddata": "Mengunduh model bahasa…",
  "loaded language traineddata": "Model bahasa siap…",
  "initializing api": "Menyiapkan bahasa…",
  "initialized api": "Bahasa siap…",
  "recognizing text": "Membaca teks…",
};

export function stageLabel(status) {
  return STAGE_LABEL[status] || "Bekerja…";
}

export function progressRatio(status, progress) {
  if (status === "recognizing text") return 0.28 + progress * 0.72;
  return progress * 0.28;
}

let cache = { langs: null, promise: null };
let progressHandler = null;

export async function getWorker(langs, onProgress) {
  progressHandler = onProgress;

  if (cache.promise && cache.langs === langs) return cache.promise;

  const stale = cache.promise;
  cache = { langs, promise: null };

  if (stale) {
    try {
      const old = await stale;
      await old.terminate();
    } catch {
      /* worker lama sudah mati, abaikan */
    }
  }

  cache.promise = (async () => {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker(langs, 1, {
      workerPath: "/tesseract/worker.min.js",
      corePath: "/tesseract/core",
      langPath: "/tesseract/lang",
      gzip: true,
      workerBlobURL: true,
      logger: (m) => progressHandler?.({ status: m.status, progress: m.progress ?? 0 }),
    });
    await worker.setParameters({ preserve_interword_spaces: "1" });
    return worker;
  })();

  try {
    return await cache.promise;
  } catch (err) {
    cache = { langs: null, promise: null };
    throw err;
  }
}

export async function terminateWorker() {
  const current = cache.promise;
  cache = { langs: null, promise: null };
  if (!current) return;
  try {
    const worker = await current;
    await worker.terminate();
  } catch {
    /* tidak ada yang perlu dibersihkan */
  }
}

/**
 * Turunkan resolusi foto besar supaya OCR lebih cepat dan tidak kehabisan memori.
 * Mengembalikan canvas (atau file asli kalau sudah cukup kecil).
 */
export async function prepareImage(file, maxSide = 2400) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      "Gambar tidak bisa dibaca browser. Coba format JPG, PNG, atau WEBP."
    );
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale >= 1) {
    bitmap.close?.();
    return file;
  }

  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  return canvas;
}
