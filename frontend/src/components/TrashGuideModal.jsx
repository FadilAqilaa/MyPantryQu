import React, { useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';

const DEFAULT_GUIDES = [
  {
    id_waste_guide: 'default-1',
    jenis_sampah: 'Sisa Sayuran',
    intruksi: 'Pisahkan dari sampah kering dan olah menjadi kompos atau pakan organik.',
  },
  {
    id_waste_guide: 'default-2',
    jenis_sampah: 'Sayuran & Buah',
    intruksi:
      'Pisahkan sisa sayuran atau buah busuk (Zona Merah) dari sampah plastik/kemasan. Jika tidak berbau menyengat berlebihan dan bebas hama, cacah kecil lalu masukkan ke komposter atau biopori agar terurai menjadi kompos; bila sudah berlendir/berjamur berat, bungkus rapat di wadah organik terpisah agar tidak mengundang lalat dan bau.',
  },
  {
    id_waste_guide: 'default-3',
    jenis_sampah: 'Daging & Ikan',
    intruksi:
      'Jangan langsung membuang daging atau ikan busuk (Zona Merah) ke komposter terbuka karena memicu bau tajam dan bakteri patogen. Bungkus rapat dengan kertas/kantong kedap atau bekukan terlebih dahulu sebelum dibuang ke tempat sampah residu/organik terkelola sesuai aturan daerah agar tidak mencemari lingkungan sekitar.',
  },
];

export default function TrashGuideModal({
  item,
  onConfirm,
  onCancel,
  guides = [],
}) {
  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onCancel]);

  // Wajib ada: jangan tampilkan modal jika tidak ada item yang dipilih untuk dibuang
  if (!item) return null;

  const listGuides = guides.length > 0 ? guides : DEFAULT_GUIDES;

  return (
    <div
      onClick={() => onCancel?.()}
      className="fixed inset-0 z-50 bg-black/45 flex items-end justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl px-5 pt-6 pb-8 max-h-[85vh] overflow-y-auto animate-sheet-up shadow-xl"
      >
        {/* Header & Tombol Close */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Panduan Pemilahan Sampah
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Panduan memilah sisa <span className="font-semibold text-gray-700">{item.nama}</span> dengan aman
            </p>
          </div>

          <button
            type="button"
            onClick={() => onCancel?.()}
            aria-label="Tutup panduan"
            className="p-2 -mr-2 -mt-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Ringkasan Kategori */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-[#EAF4EA] p-4 rounded-2xl">
            <h3 className="text-sm font-bold text-[#2D6A3E] mb-1">
              Organik
            </h3>
            <p className="text-xs text-[#3A5A40] leading-relaxed">
              Pisahkan sisa makanan dan masukkan ke tempat kompos.
            </p>
          </div>

          <div className="bg-[#EDF2FA] p-4 rounded-2xl">
            <h3 className="text-sm font-bold text-[#2B4C7E] mb-1">
              Anorganik
            </h3>
            <p className="text-xs text-[#3D5A80] leading-relaxed">
              Plastik pembungkus dibilas lalu ke tempat sampah kuning.
            </p>
          </div>
        </div>

        {/* Daftar Panduan Detail */}
        <div className="space-y-3">
          {listGuides.map((guide, idx) => (
            <div
              key={guide.id_waste_guide || idx}
              className="bg-[#F8F9F8] border border-gray-100 p-4 rounded-2xl"
            >
              <h3 className="text-sm font-bold text-gray-900 mb-1.5">
                {guide.jenis_sampah}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {guide.intruksi || guide.instruksi}
              </p>
            </div>
          ))}
        </div>

        {/* Tombol Aksi Batal & Konfirmasi Buang */}
        <div className="flex gap-3 mt-5">
          <button
            type="button"
            onClick={() => onCancel?.()}
            className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-800"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={() => onConfirm?.(item)}
            className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white flex items-center justify-center gap-2"
          >
            <Trash2 size={16} />
            Buang Bahan
          </button>
        </div>
      </div>
    </div>
  );
}