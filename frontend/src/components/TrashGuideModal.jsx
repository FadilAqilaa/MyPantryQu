import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

export default function TrashGuideModal({ isOpen, onClose }) {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchGuides = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/waste-guides`);
      if (!res.ok) {
        throw new Error(`Gagal memuat panduan sampah (HTTP ${res.status})`);
      }
      const json = await res.json();
      setGuides(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat panduan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchGuides();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={() => onClose?.()}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "#ffffff",
          color: "#111827",
          borderRadius: "10px",
          width: "100%",
          maxWidth: "640px",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
            flexShrink: 0,
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>Panduan Sampah</h2>
          <button
            type="button"
            onClick={() => onClose?.()}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              backgroundColor: "#f9fafb",
              color: "#111827",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Tutup (×)
          </button>
        </div>

        <div
          style={{
            padding: "16px 18px",
            overflowY: "auto",
            flex: 1,
            lineHeight: 1.6,
          }}
        >
          {loading && <p>Memuat panduan sampah...</p>}

          {error && (
            <div style={{ color: "#b91c1c" }}>
              <p>{error}</p>
              <button type="button" onClick={fetchGuides}>
                Coba Lagi
              </button>
            </div>
          )}

          {!loading && !error && guides.length === 0 && (
            <p>Belum ada data panduan sampah.</p>
          )}

          {!loading && !error && guides.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {guides.map((item, idx) => (
                <div
                  key={item.id_waste_guide ?? item.id ?? idx}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "8px",
                    backgroundColor: "#f9fafb",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: "4px" }}>
                    {item.jenis_sampah || `Panduan ${idx + 1}`}
                  </div>
                  <p style={{ margin: 0, color: "#374151" }}>
                    {item.intruksi || item.instruksi || "-"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}