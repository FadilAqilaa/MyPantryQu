import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000";
const ADMIN_ID_DEFAULT = "765e677d-9017-4734-bdd6-1c50bce6e6f5";

export default function AdminPage() {
  const [namaResep, setNamaResep] = useState("");
  const [bahan, setBahan] = useState("");
  const [langkahPembuatan, setLangkahPembuatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanNama = namaResep.trim();
    const cleanBahan = bahan.trim();
    const cleanLangkah = langkahPembuatan.trim();

    if (!cleanNama || !cleanBahan) {
      setError("Nama resep dan bahan-bahan wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/recipes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_resep: cleanNama,
          bahan: cleanBahan,
          langkah_pembuatan: cleanLangkah || null,
          id_admin: ADMIN_ID_DEFAULT,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Gagal menyimpan resep (HTTP ${res.status})`);
      }

      setSuccessMsg(`Resep "${cleanNama}" berhasil ditambahkan!`);
      setNamaResep("");
      setBahan("");
      setLangkahPembuatan("");
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengirim data.");
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: "14px",
    fontFamily: "inherit",
  };

  const labelStyle = {
    display: "block",
    marginBottom: "6px",
    fontWeight: 600,
    fontSize: "14px",
    color: "#1e293b",
  };

  return (
    <div style={{ maxWidth: "560px", margin: "24px auto", padding: "0 16px" }}>
      <h2 style={{ marginBottom: "16px", fontSize: "22px" }}>
        Halaman Admin — Tambah Resep
      </h2>

      {loading && (
        <p
          role="status"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            backgroundColor: "#f1f5f9",
            color: "#334155",
          }}
        >
          Menyimpan data ke server...
        </p>
      )}

      {error && (
        <p
          role="alert"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
          }}
        >
          Error: {error}
        </p>
      )}

      {successMsg && (
        <p
          role="status"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            backgroundColor: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#15803d",
          }}
        >
          {successMsg}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gap: "16px",
          padding: "20px",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#f8fafc",
        }}
      >
        <div>
          <label htmlFor="nama-resep" style={labelStyle}>
            Nama Resep
          </label>
          <input
            id="nama-resep"
            type="text"
            value={namaResep}
            onChange={(e) => setNamaResep(e.target.value)}
            placeholder="Contoh: Nasi Goreng Kampung"
            required
            style={fieldStyle}
          />
        </div>

        <div>
          <label htmlFor="bahan-resep" style={labelStyle}>
            Bahan-bahan
          </label>
          <textarea
            id="bahan-resep"
            value={bahan}
            onChange={(e) => setBahan(e.target.value)}
            placeholder="Contoh: nasi putih, bawang merah, bawang putih, telur, kecap manis"
            required
            rows={3}
            style={{ ...fieldStyle, resize: "vertical" }}
          />
        </div>

        <div>
          <label htmlFor="langkah-pembuatan" style={labelStyle}>
            Langkah Pembuatan
          </label>
          <textarea
            id="langkah-pembuatan"
            value={langkahPembuatan}
            onChange={(e) => setLangkahPembuatan(e.target.value)}
            placeholder="Tuliskan langkah memasak secara berurutan..."
            rows={4}
            style={{ ...fieldStyle, resize: "vertical" }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            backgroundColor: loading ? "#94a3b8" : "#16a34a",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "14px",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Menyimpan..." : "Simpan Resep"}
        </button>
      </form>
    </div>
  );
}