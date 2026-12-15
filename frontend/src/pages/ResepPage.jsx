import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, BookmarkCheck } from 'lucide-react';
import { SESSION_STORAGE_KEY } from './LoginPage';

const API_URL =
  import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

function normalizeServerRecipe(item, idx, isFeaturedFallback = false) {
  const rawBahan = Array.isArray(item.bahanUtama)
    ? item.bahanUtama
    : typeof item.bahan === 'string'
    ? item.bahan
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];

  const langkahList = Array.isArray(item.langkah)
    ? item.langkah
    : typeof item.langkah_pembuatan === 'string' && item.langkah_pembuatan.trim()
    ? item.langkah_pembuatan
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['Ikuti langkah persiapan dan pengolahan sesuai bahan yang tersedia.'];

  return {
    id: item.id ?? item.id_recipe ?? item.id_resep ?? `srv-${idx}`,
    nama: item.nama ?? item.nama_resep ?? `Resep ${idx + 1}`,
    waktu: item.waktu || '15 menit',
    tingkat: item.tingkat || 'Mudah',
    bahanUtama: rawBahan,
    bahanTambahan: Array.isArray(item.bahanTambahan) ? item.bahanTambahan : [],
    isFeatured: Boolean(item.isFeatured ?? isFeaturedFallback),
    isUserOwned: Boolean(item.isUserOwned || item.id_user),
    langkah: langkahList,
    foto_url: item.foto_url || null,
  };
}

export default function ResepPage({
  items = [],
  customRecipes = [],
  serverRecipes = [],
  onOpenAddRecipe,
}) {
  const [selectedFilter, setSelectedFilter] = useState('Semua');
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [fetchedRecipes, setFetchedRecipes] = useState([]);
  const [recommendedKeys, setRecommendedKeys] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const prevCustomLenRef = useRef(customRecipes.length);

  // Otomatis pindah ke tab "Resep Andalan" setelah menambah resep baru
  useEffect(() => {
    if (customRecipes.length > prevCustomLenRef.current) {
      setSelectedFilter('Resep Andalan');
    }
    prevCustomLenRef.current = customRecipes.length;
  }, [customRecipes.length]);

  useEffect(() => {
    let active = true;

    const loadRecipes = async () => {
      let token = null;
      try {
        const saved = localStorage.getItem(SESSION_STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : null;
        token = parsed?.access_token || null;
      } catch {
        token = null;
      }

      if (!token) return;

      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

      setLoading(true);
      setError(null);

      try {
        const [res, recRes] = await Promise.all([
          fetch(`${API_URL}/recipes`, { headers }),
          fetch(`${API_URL}/rekomendasi-zona-kuning`, { headers }).catch(() => null),
        ]);

        if (!res.ok) {
          throw new Error(`Gagal memuat resep (HTTP ${res.status})`);
        }

        const json = await res.json().catch(() => ({}));
        const allList = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];

        const recIds = new Set();
        if (recRes && recRes.ok) {
          const recJson = await recRes.json().catch(() => ({}));
          const recList = Array.isArray(recJson.data)
            ? recJson.data
            : Array.isArray(recJson)
            ? recJson
            : [];
          recList.forEach((r) => {
            if (r.id_recipe) recIds.add(String(r.id_recipe));
            if (r.nama_resep) recIds.add(r.nama_resep.toLowerCase());
          });
        }

        if (active) {
          setRecommendedKeys(recIds);
          const mapped = allList.map((item, idx) => {
            const isRec =
              recIds.has(String(item.id_recipe)) ||
              recIds.has((item.nama_resep || '').toLowerCase());
            return normalizeServerRecipe(item, idx, isRec);
          });
          setFetchedRecipes(mapped);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Terjadi kesalahan saat mengambil data resep.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadRecipes();
    return () => {
      active = false;
    };
  }, []);

  const yellowItems = items.filter((i) => i.sisaHari >= 1 && i.sisaHari <= 3);
  const filterTags = ['Semua', 'Resep Andalan', ...yellowItems.map((i) => i.nama)];
  const inventoryNames = items.map((i) => (i.nama || '').toLowerCase());

  const normalizedCustomRecipes = customRecipes.map((cr) => ({
    ...cr,
    isUserOwned: true,
  }));

  const mergedServerRecipes = (
    fetchedRecipes.length > 0 ? fetchedRecipes : serverRecipes
  ).map((sr) => {
    const matchingCustom = normalizedCustomRecipes.find(
      (cr) => (cr.nama || '').toLowerCase() === (sr.nama || '').toLowerCase()
    );
    return {
      ...sr,
      isUserOwned: Boolean(sr.isUserOwned || sr.id_user || matchingCustom),
      isFeatured:
        sr.isFeatured ||
        recommendedKeys.has(String(sr.id)) ||
        recommendedKeys.has((sr.nama || '').toLowerCase()),
    };
  });

  const allRecipes = [
    ...normalizedCustomRecipes.filter(
      (cr) =>
        !mergedServerRecipes.some(
          (sr) => (sr.nama || '').toLowerCase() === (cr.nama || '').toLowerCase()
        )
    ),
    ...mergedServerRecipes,
  ];

  const filteredRecipes = allRecipes.filter((resep) => {
    if (selectedFilter === 'Semua') return true;
    if (selectedFilter === 'Resep Andalan') return Boolean(resep.isUserOwned);
    return (resep.bahanUtama || []).some((b) =>
      b.includes(selectedFilter.toLowerCase())
    );
  });

  return (
    <div className="pb-24 px-5 pt-7">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resep untukmu</h1>
          <p className="text-xs text-gray-500 mt-1">
            {selectedFilter === 'Resep Andalan'
              ? 'Koleksi resep andalan yang kamu buat sendiri'
              : 'Memakai bahan zona kuning (1–3 hari lagi)'}
          </p>
        </div>
        {onOpenAddRecipe && (
          <button
            type="button"
            onClick={onOpenAddRecipe}
            className="p-2.5 bg-[#2D7A53] text-white rounded-xl shadow-sm hover:bg-[#246343]"
            title="Tambah Resep Andalan"
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      {loading && (
        <p className="text-xs text-gray-500 mb-3">Memuat daftar resep...</p>
      )}
      {error && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mb-3">
          {error} — menampilkan resep yang tersedia.
        </p>
      )}

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        {filterTags.map((tag) => (
          <button
            type="button"
            key={tag}
            onClick={() => setSelectedFilter(tag)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 transition-colors ${
              selectedFilter === tag
                ? 'bg-[#2D7A53] text-white'
                : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {filteredRecipes.length === 0 ? (
        <div className="bg-gray-100/80 p-5 rounded-2xl text-xs text-gray-600 text-center space-y-3">
          <p>
            {selectedFilter === 'Resep Andalan'
              ? 'Kamu belum memiliki resep andalan. Yuk tambahkan resep kreasimu sendiri!'
              : 'Belum ada resep yang cocok dengan filter ini.'}
          </p>
          {selectedFilter === 'Resep Andalan' && onOpenAddRecipe && (
            <button
              type="button"
              onClick={onOpenAddRecipe}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D7A53] text-white font-semibold rounded-xl hover:bg-[#246343]"
            >
              <Plus size={14} /> Tambah Resep Andalan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRecipes.map((resep) => {
            const bahanUtama = resep.bahanUtama || [];
            const adaBahan = bahanUtama.filter((b) =>
              inventoryNames.some((inv) => inv.includes(b))
            );
            const kurangBahan = [
              ...bahanUtama.filter((b) => !adaBahan.includes(b)),
              ...(resep.bahanTambahan || []),
            ];

            return (
              <div
                key={resep.id}
                onClick={() => setActiveRecipe(resep)}
                className="bg-white p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] cursor-pointer hover:bg-gray-50 transition-colors"
              >
                {resep.foto_url && (
                  <img
                    src={resep.foto_url}
                    alt={resep.nama}
                    className="w-full h-36 object-cover rounded-xl mb-3"
                  />
                )}
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-gray-900">{resep.nama}</h2>
                  {resep.isUserOwned && (
                    <span className="inline-flex items-center gap-1 bg-[#E8F3ED] text-[#2D7A53] text-[10px] font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0">
                      <BookmarkCheck size={11} /> Resep Andalan
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {resep.waktu || '15 menit'} · {resep.tingkat || 'Mudah'}
                </p>

                <p className="text-xs text-gray-600 mt-1">
                  {adaBahan.length > 0 && `Ada: ${adaBahan.join(', ')}`}
                  {adaBahan.length > 0 && kurangBahan.length > 0 && ' · '}
                  {kurangBahan.length > 0 && `Kurang: ${kurangBahan.join(', ')}`}
                </p>

                {resep.isFeatured && (
                  <span className="inline-block mt-3 bg-[#F9EBC3] text-[#9A6B16] text-[11px] font-semibold px-3 py-1 rounded-full">
                    ! Menggunakan bahan segera kedaluwarsa
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

    {activeRecipe &&
     createPortal(
       <div
         onClick={() => setActiveRecipe(null)}
         className="fixed inset-0 bg-black/50 z-[9999] flex items-end sm:items-center justify-center px-0 sm:px-4"
       >
         <div
           onClick={(e) => e.stopPropagation()}
           className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 max-h-[85vh] overflow-y-auto shadow-xl animate-sheet-up"
         >
           {activeRecipe.foto_url && (
             <img
               src={activeRecipe.foto_url}
               alt={activeRecipe.nama}
               className="w-full h-44 object-cover rounded-2xl mb-4"
             />
           )}
           <h3 className="text-xl font-bold text-gray-900">{activeRecipe.nama}</h3>
           <p className="text-xs text-gray-500 mt-1 mb-4">
             {activeRecipe.waktu || '15 menit'} · {activeRecipe.tingkat || 'Mudah'}
           </p>
           <h4 className="text-xs font-bold text-gray-800 mb-2">Cara Membuat:</h4>
           <ol className="list-decimal list-inside space-y-2 text-xs text-gray-700 mb-6">
             {(activeRecipe.langkah || []).map((step, idx) => (
               <li key={idx} className="leading-relaxed">
                 {step}
               </li>
             ))}
           </ol>
           <button
             type="button"
             onClick={() => setActiveRecipe(null)}
             className="w-full bg-[#2D7A53] text-white font-semibold py-3 rounded-xl text-sm"
           >
             Tutup Resep
           </button>
         </div>
       </div>,
       document.body
     )}
    </div>
  );
}