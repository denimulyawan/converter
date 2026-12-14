import {
  IconAlert,
  IconCheck,
  IconCopy,
  IconDownload,
  IconSparkles,
  IconTrash,
} from "./Icons";

function confidenceTone(value) {
  if (value >= 85) return "good";
  if (value >= 65) return "ok";
  return "low";
}

function EmptyArt() {
  return (
    <div className="empty-art" aria-hidden="true">
      <svg viewBox="0 0 240 170" width="240" height="170" fill="none">
        <circle cx="120" cy="86" r="66" fill="#FFF2EA" />
        <circle cx="168" cy="56" r="36" fill="#E9F7F0" />
        <circle cx="66" cy="124" r="28" fill="#F2ECFF" />
        <g transform="rotate(-6 108 84)">
          <rect
            x="66"
            y="42"
            width="90"
            height="90"
            rx="18"
            fill="#FFFFFF"
            stroke="#EFE7F9"
            strokeWidth="2"
          />
          <rect x="81" y="60" width="60" height="7" rx="3.5" fill="#EAE2F8" />
          <rect x="81" y="75" width="46" height="7" rx="3.5" fill="#F5EFE8" />
          <rect x="81" y="90" width="54" height="7" rx="3.5" fill="#EAE2F8" />
          <rect x="81" y="105" width="34" height="7" rx="3.5" fill="#F5EFE8" />
        </g>
        <g transform="rotate(9 166 116)">
          <rect
            x="142"
            y="96"
            width="50"
            height="44"
            rx="13"
            fill="#FFFFFF"
            stroke="#E5EFFB"
            strokeWidth="2"
          />
          <circle cx="155" cy="110" r="4" fill="#C6DEFF" />
          <path
            d="M147 132l12-12 8 8 6-6 11 11"
            stroke="#FFC9B2"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M186 38l2.6 6.4 6.4 2.6-6.4 2.6-2.6 6.4-2.6-6.4-6.4-2.6 6.4-2.6L186 38z"
          fill="#FFD6BF"
        />
        <path
          d="M52 44l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8L52 44z"
          fill="#D9C9FF"
        />
      </svg>
    </div>
  );
}

export default function ResultPanel({
  status,
  progress,
  stage,
  text,
  confidence,
  elapsed,
  error,
  onEdit,
  onCopy,
  onDownload,
  onClearText,
}) {
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const done = status === "done";
  const processing = status === "processing";
  const percent = Math.round(progress * 100);

  return (
    <section className="card result-card" aria-labelledby="result-title" aria-live="polite">
      <div className="card-head">
        <div className="card-heading">
          <h2 id="result-title" className="card-title">
            Hasil teks
          </h2>
          <p className="card-sub">
            {done && text
              ? `${words} kata · ${chars} karakter`
              : "Bisa langsung diedit sebelum disalin."}
          </p>
        </div>
        {done && text && confidence != null && (
          <span className={`conf conf-${confidenceTone(confidence)}`}>
            <IconCheck size={14} />
            {confidence}%
          </span>
        )}
      </div>

      {processing ? (
        <div className="processing">
          <div className="proc-top">
            <span className="proc-stage">{stage}</span>
            <span className="proc-pct">{percent}%</span>
          </div>
          <div className="bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${Math.max(4, percent)}%` }} />
          </div>
          <div className="skeleton">
            <i style={{ width: "88%" }} />
            <i style={{ width: "96%" }} />
            <i style={{ width: "72%" }} />
            <i style={{ width: "84%" }} />
            <i style={{ width: "58%" }} />
          </div>
        </div>
      ) : status === "error" ? (
        <div className="error-box">
          <span className="error-icon">
            <IconAlert size={20} />
          </span>
          <div>
            <strong>Tidak berhasil membaca gambar</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : done && text ? (
        <>
          <textarea
            className="output"
            value={text}
            onChange={(event) => onEdit(event.target.value)}
            spellCheck={false}
            aria-label="Teks hasil OCR"
          />
          <div className="actions">
            <button type="button" className="action action-primary" onClick={onCopy}>
              <IconCopy size={17} />
              Salin teks
            </button>
            <button type="button" className="action" onClick={onDownload}>
              <IconDownload size={17} />
              Unduh .txt
            </button>
            <button type="button" className="action action-subtle" onClick={onClearText}>
              <IconTrash size={17} />
              Hapus
            </button>
          </div>
          {elapsed && (
            <p className="meta-line">
              <IconSparkles size={14} />
              Selesai dalam {elapsed} detik · keyakinan {confidence}%
            </p>
          )}
        </>
      ) : done ? (
        <div className="empty-state">
          <EmptyArt />
          <p className="empty-title">Belum ada teks yang terbaca</p>
          <p className="empty-sub">
            Coba gambar yang lebih tajam, tegak, dan pencahayaannya cukup.
          </p>
        </div>
      ) : (
        <div className="empty-state">
          <EmptyArt />
          <p className="empty-title">Teks hasil akan muncul di sini</p>
          <p className="empty-sub">
            Unggah gambar, lalu tekan “Ubah jadi teks”. Kamu bisa mengedit hasilnya
            sebelum disalin.
          </p>
        </div>
      )}
    </section>
  );
}
