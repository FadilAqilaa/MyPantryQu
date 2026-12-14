import React, { useState, useEffect, useCallback } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

export default function TrashGuideModal({
  isOpen = true,
  item,
  onConfirm,
  onCancel,
  onClose,
}) {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleClose = useCallback(() => {
    if (typeof onClose === 'function') {
      onClose();
    }
    if (typeof onCancel === 'function') {
      onCancel();
    }
  }, [onClose, onCancel]);

  const fetchWasteGuides = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/waste-guides`);
      if (!res.ok) {
        throw new Error(`Gagal memuat panduan sampah (HTTP ${res.status})`);
      }
      const result = await res.json();
      setGuides(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err.message || 'Gagal memuat panduan dari server, menampilkan panduan standar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchWasteGuides();
  }, [isOpen, fetchWasteGuides]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const targetName = (item?.nama || 'bahan makanan').toLowerCase();
  const organikGuide = guides.find(
    (g) =>
      (g.jenis_sampah || '').toLowerCase().includes('organik') &&
      !(g.jenis_sampah || '').toLowerCase().includes('anorganik')
  );
  const anorganikGuide = guides.find((g) =>
    (g.jenis_sampah || '').toLowerCase().includes('anorganik')
  );
  const extraGuides = guides.filter(
    (g) => g !== organikGuide && g !== anorganikGuide
  );

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center max-w-md mx-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full rounded-t-3xl p-6 shadow-2xl animate-sheet-up max-h-[85vh] overflow-y-auto"
      >
        <h2 className="text-xl font-bold text-gray-900">
          {item ? `Buang ${targetName}?` : 'Panduan Pemilahan Sampah'}
        </h2>
        <div className="flex items-center gap-2 mt-1 mb-4">
          <span className="text-xs text-gray-500">
            {item
              ? `${item.nama} · ${item.jumlah} ·`
              : 'Panduan memilah sisa bahan dapur dengan aman'}
          </span>
          {item && (
            <span className="bg-[#FADBD8] text-[#A93226] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
              {item.sisaHari < 1 ? '× Kedaluwarsa' : 'Sisa stok'}
            </span>
          )}
        </div>

        {loading && (
          <p className="text-xs text-[#2D7A53] font-medium mb-3">
            Memuat panduan pemilahan sampah...
          </p>
        )}

        {error && (
          <div className="mb-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchWasteGuides}
              className="font-bold text-[#2D7A53] underline shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-[#E5F2EB] p-3.5 rounded-2xl">
            <h3 className="text-xs font-bold text-[#2D7A53] mb-1">Organik</h3>
            <p className="text-[11px] text-gray-700 leading-relaxed">
              {organikGuide?.intruksi ||
                organikGuide?.instruksi ||
                `Sisa ${targetName} masuk tempat sampah hijau atau kompos.`}
            </p>
          </div>

          <div className="bg-[#E6EFF8] p-3.5 rounded-2xl">
            <h3 className="text-xs font-bold text-[#285A8C] mb-1">Anorganik</h3>
            <p className="text-[11px] text-gray-700 leading-relaxed">
              {anorganikGuide?.intruksi ||
                anorganikGuide?.instruksi ||
                'Plastik pembungkus dibilas lalu ke tempat sampah kuning.'}
            </p>
          </div>
        </div>

        {extraGuides.length > 0 && (
          <div className="space-y-2 mb-4">
            {extraGuides.map((g, idx) => (
              <div
                key={g.id_waste_guide ?? g.id ?? idx}
                className="bg-gray-50 border border-gray-200 p-3 rounded-2xl"
              >
                <h4 className="text-xs font-bold text-gray-800 mb-0.5">
                  {g.jenis_sampah}
                </h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  {g.intruksi || g.instruksi}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-gray-500 leading-relaxed mb-5">
          Tidak apa-apa, ini hal yang wajar. Memilah dengan benar tetap membantu lingkungan.
        </p>

        {item && typeof onConfirm === 'function' && (
          <button
            type="button"
            onClick={() => onConfirm(item)}
            className="w-full bg-[#2D7A53] hover:bg-[#246343] text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm"
          >
            Konfirmasi Buang
          </button>
        )}

        <button
          type="button"
          onClick={handleClose}
          className="w-full text-[#2D7A53] font-semibold py-3 text-sm mt-1 hover:underline"
        >
          {item ? 'Batal' : 'Tutup'}
        </button>
      </div>
    </div>
  );
}