import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

export default function ResepPage() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRecipes = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/recipes`);
      if (!res.ok) {
        throw new Error(`Gagal memuat resep (HTTP ${res.status})`);
      }
      const json = await res.json();
      setRecipes(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengambil data resep.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  if (loading) {
    return <p>Memuat daftar resep dari server...</p>;
  }

  if (error) {
    return (
      <div>
        <p style={{ color: "red" }}>Error: {error}</p>
        <button type="button" onClick={fetchRecipes}>
          Coba Lagi
        </button>
      </div>
    );
  }

  const featuredRecipe = recipes[0] || null;
  const otherRecipes = recipes.slice(1);

  return (
    <div>
      <h2>Resep Unggulan</h2>
      {featuredRecipe ? (
        <div
          style={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "16px",
            marginBottom: "24px",
          }}
        >
          {featuredRecipe.foto_url && (
            <img
              src={featuredRecipe.foto_url}
              alt={featuredRecipe.nama_resep}
              style={{
                maxWidth: "320px",
                width: "100%",
                height: "auto",
                objectFit: "cover",
                borderRadius: "6px",
                marginBottom: "10px",
              }}
            />
          )}
          <h3 style={{ marginTop: 0 }}>{featuredRecipe.nama_resep}</h3>
          <p>
            <strong>Bahan:</strong> {featuredRecipe.bahan}
          </p>
          {featuredRecipe.langkah_pembuatan && (
            <p style={{ marginBottom: 0 }}>
              <strong>Langkah Pembuatan:</strong> {featuredRecipe.langkah_pembuatan}
            </p>
          )}
        </div>
      ) : (
        <p>Belum ada resep tersedia.</p>
      )}

      <h2>Daftar Resep ({otherRecipes.length})</h2>
      {otherRecipes.length === 0 ? (
        <p>Belum ada resep tambahan lainnya.</p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {otherRecipes.map((item, idx) => (
            <div
              key={item.id_recipe ?? item.id_resep ?? idx}
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "12px",
              }}
            >
              {item.foto_url && (
                <img
                  src={item.foto_url}
                  alt={item.nama_resep}
                  style={{
                    maxWidth: "200px",
                    width: "100%",
                    height: "auto",
                    objectFit: "cover",
                    borderRadius: "6px",
                    marginBottom: "8px",
                  }}
                />
              )}
              <h4 style={{ marginTop: 0 }}>{item.nama_resep}</h4>
              <p>
                <strong>Bahan:</strong> {item.bahan}
              </p>
              {item.langkah_pembuatan && (
                <p style={{ marginBottom: 0 }}>
                  <strong>Langkah Pembuatan:</strong> {item.langkah_pembuatan}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}