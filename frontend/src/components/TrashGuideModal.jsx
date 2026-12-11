import React, { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

export default function TrashGuideModal({ item, onConfirm, onCancel }) {
  const [guides, setGuides] = useState([]);

  useEffect(() => {
    if (!item) return;

    const fetchWasteGuides = async () => {
      try {
        const res = await fetch(`${API_URL}/waste-guides`);
        if (!res.ok) return;
        const result = await res.json();
        if (Array.isArray(result.data) && result.data.length > 0) {
          setGuides(result.data);
        }
      } catch {
        // Gunakan fallback teks lokal jika backend sedang offline
      }
    };

    fetchWasteGuides();
  }, [item]);

  if (!item) return null;

  const organikGuide = guides.find((g) =>
    (g.jenis_sampah || '').toLowerCase().includes('organik') &&
    !(g.jenis_sampah || '').toLowerCase().includes('anorganik')
  );
  const anorganikGuide = guides.find((g) =>
    (g.jenis_sampah || '').toLowerCase().includes('anorganik')
  );

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center max-w-md mx-auto">
      <div className="bg-white w-full rounded-t-3xl p-6 shadow-2xl animate-sheet-up">
        <h2 className="text-xl font-bold text-gray-900">
          Buang {item.nama.toLowerCase()}?
        </h2>
        <div className="flex items-center gap-2 mt-1 mb-4">
          <span className="text-xs text-gray-500">
            {item.nama} · {item.jumlah} ·
          </span>
          <span className="bg-[#FADBD8] text-[#A93226] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            {item.sisaHari < 1 ? '× Kedaluwarsa' : 'Sisa stok'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-[#E5F2EB] p-3.5 rounded-2xl">
            <h3 className="text-xs font-bold text-[#2D7A53] mb-1">Organik</h3>
            <p className="text-[11px] text-gray-700 leading-relaxed">
              {organikGuide?.intruksi ||
                `Sisa ${item.nama.toLowerCase()} masuk tempat sampah hijau atau kompos.`}
            </p>
          </div>

          <div className="bg-[#E6EFF8] p-3.5 rounded-2xl">
            <h3 className="text-xs font-bold text-[#285A8C] mb-1">Anorganik</h3>
            <p className="text-[11px] text-gray-700 leading-relaxed">
              {anorganikGuide?.intruksi ||
                'Plastik pembungkus dibilas lalu ke tempat sampah kuning.'}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-gray-500 leading-relaxed mb-5">
          Tidak apa-apa, ini hal yang wajar. Memilah dengan benar tetap membantu lingkungan.
        </p>

        <button
          onClick={() => onConfirm(item)}
          className="w-full bg-[#2D7A53] hover:bg-[#246343] text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm"
        >
          Konfirmasi Buang
        </button>

        <button
          onClick={onCancel}
          className="w-full text-[#2D7A53] font-semibold py-3 text-sm mt-1 hover:underline"
        >
          Batal
        </button>
      </div>
    </div>
  );
}