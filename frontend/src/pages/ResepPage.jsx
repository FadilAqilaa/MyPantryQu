import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

const DUMMY_RECIPES = [
  {
    id: 1,
    nama: 'Telur Dadar Susu',
    waktu: '10 menit',
    tingkat: 'Mudah',
    bahanUtama: ['telur', 'susu'],
    bahanTambahan: ['garam'],
    isFeatured: true,
    langkah: [
      'Kocok 2 butir telur bersama 3 sdm susu cair dan sejumput garam.',
      'Panaskan teflon anti lengket dengan sedikit mentega atau minyak.',
      'Tuang adonan telur, masak dengan api kecil hingga matang merata.',
    ],
  },
  {
    id: 2,
    nama: 'Bubur Susu Telur',
    waktu: '15 menit',
    tingkat: 'Mudah',
    bahanUtama: ['telur', 'susu'],
    bahanTambahan: [],
    isFeatured: false,
    langkah: [
      'Campurkan susu cair dan kuning telur dalam panci kecil, aduk rata sebelum menyalakan api.',
      'Masak dengan api sangat kecil sambil terus diaduk hingga mengental.',
    ],
  },
  {
    id: 3,
    nama: 'Omelet Bayam Keju',
    waktu: '15 menit',
    tingkat: 'Mudah',
    bahanUtama: ['telur', 'bayam'],
    bahanTambahan: ['keju', 'garam'],
    isFeatured: false,
    langkah: [
      'Iris tipis daun bayam yang sudah dicuci bersih.',
      'Kocok telur, masukkan bayam dan parutan keju, lalu goreng hingga kecokelatan.',
    ],
  },
];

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const loadRecipes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/recipes`);
        if (!res.ok) {
          throw new Error(`Gagal memuat resep (HTTP ${res.status})`);
        }
        const json = await res.json().catch(() => ({}));
        const allList = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];

        let recIds = new Set();
        try {
          const recRes = await fetch(`${API_URL}/rekomendasi-zona-kuning`);
          if (recRes.ok) {
            const recJson = await recRes.json().catch(() => ({}));
            const recList = Array.isArray(recJson.data)
              ? recJson.data
              : Array.isArray(recJson)
              ? recJson
              : [];
            recIds = new Set(
              recList.map((r) => r.id ?? r.id_recipe ?? r.id_resep ?? r.nama_resep)
            );
          }
        } catch {
          // Abaikan error endpoint rekomendasi opsional jika belum tersedia
        }

        if (active) {
          const mapped = allList.map((item, idx) => {
            const key = item.id ?? item.id_recipe ?? item.id_resep ?? item.nama_resep;
            return normalizeServerRecipe(item, idx, recIds.has(key));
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
  const filterTags = ['Semua', ...yellowItems.map((i) => i.nama)];
  const inventoryNames = items.map((i) => (i.nama || '').toLowerCase());

  const combinedServerRecipes = [
    ...serverRecipes,
    ...fetchedRecipes.filter(
      (fr) => !serverRecipes.some((sr) => (sr.nama || '').toLowerCase() === (fr.nama || '').toLowerCase())
    ),
  ];

  const allRecipes = [
    ...combinedServerRecipes,
    ...customRecipes,
    ...DUMMY_RECIPES.filter(
      (dummy) =>
        !combinedServerRecipes.some((sr) => (sr.nama || '').toLowerCase() === dummy.nama.toLowerCase()) &&
        !customRecipes.some((cr) => (cr.nama || '').toLowerCase() === dummy.nama.toLowerCase())
    ),
  ];

  const filteredRecipes = allRecipes.filter((resep) => {
    if (selectedFilter === 'Semua') return true;
    return (resep.bahanUtama || []).some((b) => b.includes(selectedFilter.toLowerCase()));
  });

  return (
    <div className="pb-24 px-5 pt-7">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resep untukmu</h1>
          <p className="text-xs text-gray-500 mt-1">
            Memakai bahan zona kuning (1–3 hari lagi)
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
          {error} — menampilkan resep lokal yang tersedia.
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

      {items.length === 0 || filteredRecipes.length === 0 ? (
        <div className="bg-gray-100/80 p-5 rounded-2xl text-xs text-gray-600 text-center">
          Inventaris kosong atau resep tidak ditemukan.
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
                <h2 className="text-base font-bold text-gray-900">{resep.nama}</h2>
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

      {activeRecipe && (
        <div
          onClick={() => setActiveRecipe(null)}
          className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center max-w-md mx-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto animate-sheet-up"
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
                <li key={idx} className="leading-relaxed">{step}</li>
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
        </div>
      )}
    </div>
  );
}