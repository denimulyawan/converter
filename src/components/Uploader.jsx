import { useRef, useState } from "react";
import { IconImage, IconSparkles, IconUpload, IconX } from "./Icons";

export const LANGS = [
  { value: "ind+eng", label: "Indonesia + Inggris", dot: "var(--lav)" },
  { value: "ind", label: "Indonesia", dot: "var(--mint)" },
  { value: "eng", label: "Inggris", dot: "var(--sky)" },
];

function formatSize(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function Uploader({
  fileInfo,
  onFile,
  onClear,
  lang,
  onLang,
  onRun,
  busy,
}) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const dragDepth = useRef(0);

  const openPicker = () => inputRef.current?.click();

  const handleInput = (event) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = "";
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    dragDepth.current += 1;
    setDrag(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDrag(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDrag(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <section className="card uploader-card" aria-labelledby="uploader-title">
      <div className="card-head">
        <div className="card-heading">
          <h2 id="uploader-title" className="card-title">
            Gambar sumber
          </h2>
          <p className="card-sub">PNG, JPG, WEBP, atau GIF · maksimal 20 MB</p>
        </div>
        {fileInfo && (
          <button type="button" className="ghost-btn" onClick={onClear}>
            <IconX size={15} />
            Ganti
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleInput}
        tabIndex={-1}
      />

      {!fileInfo ? (
        <div
          className={`dropzone${drag ? " is-drag" : ""}${busy ? " is-busy" : ""}`}
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openPicker();
            }
          }}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-label="Tarik gambar ke sini atau klik untuk memilih file"
        >
          <span className="dz-orbit" aria-hidden="true">
            <span className="dz-icon">
              <IconImage size={26} />
            </span>
          </span>
          <span className="dz-title">Tarik gambar ke sini</span>
          <span className="dz-sub">atau klik untuk memilih dari perangkat</span>
          <span className="dz-tags">
            <em>PNG</em>
            <em>JPG</em>
            <em>WEBP</em>
            <em>GIF</em>
          </span>
          <span className="dz-paste">
            <kbd>Ctrl</kbd> + <kbd>V</kbd> untuk menempel screenshot
          </span>
        </div>
      ) : (
        <div className="preview">
          <button
            type="button"
            className="preview-frame"
            onClick={openPicker}
            aria-label="Ganti gambar"
          >
            <img src={fileInfo.url} alt="Pratinjau gambar yang akan dibaca" />
            <span className="preview-overlay">
              <IconUpload size={16} />
              Ganti gambar
            </span>
          </button>
          <div className="preview-meta">
            <span className="file-name" title={fileInfo.name}>
              {fileInfo.name}
            </span>
            <span className="file-size">{formatSize(fileInfo.size)}</span>
          </div>
        </div>
      )}

      <div className="field">
        <span className="field-label" id="lang-label">
          Bahasa teks
        </span>
        <div className="segmented" role="group" aria-labelledby="lang-label">
          {LANGS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`seg${lang === option.value ? " is-active" : ""}`}
              onClick={() => onLang(option.value)}
              aria-pressed={lang === option.value}
            >
              <span className="seg-dot" style={{ background: option.dot }} />
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="run-btn"
        onClick={onRun}
        disabled={!fileInfo || busy}
      >
        {busy ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Sedang membaca…
          </>
        ) : (
          <>
            <IconSparkles size={19} />
            Ubah jadi teks
          </>
        )}
      </button>

      <p className="hint">
        Unduhan pertama ± 4 MB untuk model bahasa. Setelah itu tersimpan di cache
        browser, jadi pemakaian berikutnya instan.
      </p>
    </section>
  );
}
