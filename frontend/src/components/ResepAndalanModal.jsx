import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function ResepAndalanModal({ isOpen, onClose, customRecipes, onSaveRecipe, onDeleteRecipe }) {
  const [editingId, setEditingId] = useState(null);
  const [namaResep, setNamaResep] = useState('');
  const [bahan, setBahan] = useState('');
  const [langkah, setLangkah] = useState('');
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setNamaResep('');
    setBahan('');
    setLangkah('');
    setErrors({});
  };

  const handleEditClick = (resep) => {
    setEditingId(resep.id);
    setNamaResep(resep.nama);
    setBahan(resep.bahanUtama.join(', '));
    setLangkah(resep.langkah.join('\n'));
    setErrors({});
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!namaResep.trim()) newErrors.nama = 'Nama resep wajib diisi';
    if (!bahan.trim()) newErrors.bahan = 'Bahan utama wajib diisi';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSaveRecipe({
      id: editingId || Date.now(),
      nama: namaResep.trim(),
      waktu: '15 menit',
      tingkat: 'Mudah',
      bahanUtama: bahan.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean),
      bahanTambahan: [],
      isFeatured: false,
      langkah: langkah.trim()
        ? langkah.split('\n').filter(Boolean)
        : ['Siapkan semua bahan dan masak hingga matang sesuai selera.'],
    });

    resetForm();
  };

  return (
    <div className="fixed inset-0 bg-[#F8F9F8] z-50 overflow-y-auto max-w-md mx-auto px-5 py-6 animate-sheet-up">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Resep andalan</h1>
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="bg-[#2D7A53] hover:bg-[#246343] text-white text-xs font-semibold px-3.5 py-2 rounded-full shadow-sm"
        >
          + Tambah
        </button>
      </div>

      <div className="space-y-3 mb-6">
        {customRecipes.map((resep) => (
          <div
            key={resep.id}
            className="bg-white p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-gray-900 truncate">{resep.nama}</h2>
              <p className="text-xs text-gray-500 mt-0.5 truncate capitalize">
                {resep.bahanUtama.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleEditClick(resep)}
                className="px-3 py-1 rounded-full border border-gray-200 text-xs font-semibold text-gray-800 hover:bg-gray-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDeleteRecipe(resep.id)}
                className="px-3 py-1 rounded-full border border-gray-200 text-xs font-semibold text-[#A93226] hover:bg-red-50"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-base font-bold text-gray-900 mb-3">
        {editingId ? 'Edit resep' : 'Tambah resep'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4 pb-8">
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">Nama resep</label>
          <input
            type="text"
            value={namaResep}
            onChange={(e) => {
              setNamaResep(e.target.value);
              if (e.target.value.trim()) setErrors((prev) => ({ ...prev, nama: '' }));
            }}
            placeholder="Contoh: Nasi Goreng Kos"
            className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-800 focus:outline-none ${
              errors.nama ? 'border-[#B9382C]' : 'border-gray-200 focus:border-[#2D7A53]'
            }`}
          />
          {errors.nama && (
            <p className="text-[11px] font-semibold text-[#B9382C] mt-1">× {errors.nama}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Bahan-bahan <span className="font-normal text-gray-400">(pisahkan dengan koma)</span>
          </label>
          <input
            type="text"
            value={bahan}
            onChange={(e) => {
              setBahan(e.target.value);
              if (e.target.value.trim()) setErrors((prev) => ({ ...prev, bahan: '' }));
            }}
            placeholder="Contoh: Nasi, telur, bawang"
            className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-800 focus:outline-none ${
              errors.bahan ? 'border-[#B9382C]' : 'border-gray-200 focus:border-[#2D7A53]'
            }`}
          />
          {errors.bahan && (
            <p className="text-[11px] font-semibold text-[#B9382C] mt-1">× {errors.bahan}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">Langkah memasak</label>
          <textarea
            rows={4}
            value={langkah}
            onChange={(e) => setLangkah(e.target.value)}
            placeholder="Tulis langkah memasak..."
            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-[#2D7A53] hover:bg-[#246343] text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm mt-2"
        >
          Simpan
        </button>
      </form>
    </div>
  );
}
