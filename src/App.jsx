import { useCallback, useEffect, useRef, useState } from "react";
import Uploader from "./components/Uploader";
import ResultPanel from "./components/ResultPanel";
import {
  IconFileText,
  IconLock,
  IconScan,
  IconShield,
  IconSparkles,
  IconSun,
} from "./components/Icons";
import { getWorker, prepareImage, progressRatio, stageLabel } from "./lib/ocr";

const TIPS = [
  {
    icon: <IconScan size={18} />,
    bg: "#F1ECFF",
    fg: "#7a63c9",
    title: "Gambar tegak & lurus",
    text: "Sedikit miring masih terbaca, tapi tegak selalu lebih akurat.",
  },
  {
    icon: <IconSun size={18} />,
    bg: "#FFF1E2",
    fg: "#c08a3e",
    title: "Cahaya cukup",
    text: "Hindari bayangan dan pantulan yang menutupi tulisan.",
  },
  {
    icon: <IconFileText size={18} />,
    bg: "#E7F7F0",
    fg: "#3f9d78",
    title: "Resolusi memadai",
    text: "Tinggi huruf minimal ±20 piksel; foto 1000px ke atas ideal.",
  },
];

function toFriendlyError(err) {
  const message = String(err?.message || err || "");
  if (/network|fetch|Failed to load|Load failed|importScripts|traineddata/i.test(message)) {
    return "Model bahasa gagal diunduh. Periksa koneksi internet, lalu coba lagi.";
  }
  if (/memory|Array buffer allocation|out of memory/i.test(message)) {
    return "Gambar terlalu besar untuk diproses. Coba gambar dengan resolusi lebih kecil.";
  }
  return message || "Terjadi kesalahan tak terduga. Coba gambar lain.";
}

export default function App() {
  const [fileInfo, setFileInfo] = useState(null);
  const [lang, setLang] = useState("ind+eng");
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [text, setText] = useState("");
  const [confidence, setConfidence] = useState(null);
  const [elapsed, setElapsed] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const busyRef = useRef(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    busyRef.current = status === "processing";
  }, [status]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  const resetResult = useCallback(() => {
    setText("");
    setConfidence(null);
    setElapsed(null);
    setError("");
    setProgress(0);
    setStatus("idle");
  }, []);

  const handleFile = useCallback(
    (file) => {
      if (!file) return;
      if (busyRef.current) {
        showToast("Tunggu sebentar, masih membaca gambar sebelumnya.");
        return;
      }
      if (!file.type.startsWith("image/")) {
        showToast("File harus berupa gambar (PNG, JPG, WEBP).");
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        showToast("Ukuran gambar maksimal 20 MB.");
        return;
      }
      setFileInfo((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return {
          file,
          name: file.name || "tempelan.png",
          size: file.size,
          url: URL.createObjectURL(file),
        };
      });
      resetResult();
    },
    [resetResult, showToast]
  );

  const clearFile = useCallback(() => {
    if (busyRef.current) return;
    setFileInfo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    resetResult();
  }, [resetResult]);

  const handleLang = (value) => {
    if (busyRef.current || value === lang) return;
    setLang(value);
    resetResult();
  };

  const runOcr = async () => {
    if (!fileInfo || busyRef.current) return;

    setStatus("processing");
    setProgress(0.02);
    setStage("Menyiapkan gambar…");
    setText("");
    setConfidence(null);
    setError("");
    setElapsed(null);

    const startedAt = performance.now();
    try {
      const image = await prepareImage(fileInfo.file);
      const worker = await getWorker(lang, ({ status: workerStatus, progress: ratio }) => {
        setStage(stageLabel(workerStatus));
        setProgress(progressRatio(workerStatus, ratio));
      });

      const { data } = await worker.recognize(image);
      const cleaned = (data.text || "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

      setText(cleaned);
      setConfidence(Math.round(data.confidence || 0));
      setElapsed(((performance.now() - startedAt) / 1000).toFixed(1));
      setProgress(1);
      setStatus("done");
      if (!cleaned) showToast("Tidak ada teks yang terbaca. Coba gambar lain.");
    } catch (err) {
      console.error(err);
      setError(toFriendlyError(err));
      setStatus("error");
    }
  };

  const copyText = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Teks disalin ke clipboard ✓");
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        showToast("Teks disalin ke clipboard ✓");
      } catch {
        showToast("Gagal menyalin. Pilih teks lalu Ctrl+C.");
      }
    }
  };

  const downloadText = () => {
    if (!text) return;
    const base = (fileInfo?.name || "hasil-ocr")
      .replace(/\.[^.]+$/, "")
      .replace(/[^\w\-. ]+/g, "_")
      .trim();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${base || "hasil-ocr"}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    const onPaste = (event) => {
      const items = Array.from(event.clipboardData?.items || []);
      const imageItem = items.find((item) => item.type.startsWith("image/"));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (!file) return;
      event.preventDefault();
      handleFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  return (
    <div className="page">
      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark">
              <IconSparkles size={18} />
            </span>
            <span className="brand-name">Converter</span>
          </div>
          <span className="topbar-note">
            <span className="live-dot" aria-hidden="true" />
            Berjalan di browser kamu
          </span>
        </header>

        <section className="hero">
          <span className="eyebrow">
            <IconSparkles size={14} />
            OCR lokal · tanpa upload
          </span>
          <h1>
            Gambar jadi <span className="grad">teks</span>,
            <br />
            dalam sekejap.
          </h1>
          <p className="hero-sub">
            Tarik gambar, tempel screenshot, atau pilih dari galeri. Teksnya bisa
            langsung disalin dan diunduh — semuanya diproses di perangkatmu sendiri,
            bukan di server.
          </p>
          <div className="chips">
            <span className="chip">
              <IconShield size={15} />
              Tanpa upload
            </span>
            <span className="chip">
              <IconLock size={15} />
              Privasi aman
            </span>
            <span className="chip">
              <IconSparkles size={15} />
              Gratis
            </span>
          </div>
        </section>

        <main className="workspace">
          <Uploader
            fileInfo={fileInfo}
            onFile={handleFile}
            onClear={clearFile}
            lang={lang}
            onLang={handleLang}
            onRun={runOcr}
            busy={status === "processing"}
          />
          <ResultPanel
            status={status}
            progress={progress}
            stage={stage}
            text={text}
            confidence={confidence}
            elapsed={elapsed}
            error={error}
            onEdit={setText}
            onCopy={copyText}
            onDownload={downloadText}
            onClearText={resetResult}
          />
        </main>

        <section className="tips" aria-label="Tips agar hasil lebih akurat">
          {TIPS.map((tip) => (
            <article className="tip" key={tip.title}>
              <span
                className="tip-icon"
                style={{ background: tip.bg, color: tip.fg }}
                aria-hidden="true"
              >
                {tip.icon}
              </span>
              <div>
                <strong>{tip.title}</strong>
                <p>{tip.text}</p>
              </div>
            </article>
          ))}
        </section>

        <footer className="foot">
          <p>
            <IconLock size={14} />
            Gambar dan teks tidak pernah dikirim ke server mana pun.
          </p>
          <p className="foot-sub">
            Didukung Tesseract.js · jalan sepenuhnya di perangkatmu
          </p>
        </footer>
      </div>

      <div className={`toast${toast ? " is-visible" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
