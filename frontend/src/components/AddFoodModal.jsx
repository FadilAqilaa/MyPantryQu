import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Check, Camera, X } from 'lucide-react';
import { supabase } from '../supabaseClient';

const STORAGE_ESTIMATES = {
  'telur': { 'Rak dapur': 14, 'Kulkas': 21, 'Freezer': -1 },
  'telur rebus': { 'Rak dapur': 0, 'Kulkas': 7, 'Freezer': -1 },
  'ayam': { 'Rak dapur': 0, 'Kulkas': 2, 'Freezer': 270 },
  'daging ayam': { 'Rak dapur': 0, 'Kulkas': 2, 'Freezer': 270 },
  'daging sapi': { 'Rak dapur': 0, 'Kulkas': 4, 'Freezer': 180 },
  'ikan': { 'Rak dapur': 0, 'Kulkas': 2, 'Freezer': 90 },
  'udang': { 'Rak dapur': 0, 'Kulkas': 4, 'Freezer': 120 },
  'sosis': { 'Rak dapur': 0, 'Kulkas': 5, 'Freezer': 60 },
  'nugget': { 'Rak dapur': 0, 'Kulkas': 4, 'Freezer': 60 },
  'makanan matang': { 'Rak dapur': 0, 'Kulkas': 3, 'Freezer': 60 },
  'sup': { 'Rak dapur': 0, 'Kulkas': 3, 'Freezer': 60 },
  'susu': { 'Rak dapur': 0, 'Kulkas': 4, 'Freezer': 30 },
  'tomat': { 'Rak dapur': 4, 'Kulkas': 7, 'Freezer': 60 },
  'bayam': { 'Rak dapur': 1, 'Kulkas': 3, 'Freezer': -1 },
  'sayur': { 'Rak dapur': 1, 'Kulkas': 4, 'Freezer': -1 },
  'beras': { 'Rak dapur': 90, 'Kulkas': 180, 'Freezer': 365 },
  'makanan kaleng': { 'Rak dapur': 730, 'Kulkas': 730, 'Freezer': -1 },
};

export default function AddFoodModal({ isOpen, onClose, onSave, editData = null }) {
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Sayur');
  const [lokasi, setLokasi] = useState('Kulkas');
  const [jumlah, setJumlah] = useState('4');
  const [satuan, setSatuan] = useState('pcs');
  const [tglBeli, setTglBeli] = useState('2026-12-04');
  const [tidakTahuExp, setTidakTahuExp] = useState(true);
  const [tglExpManual, setTglExpManual] = useState('');
  const [errorNama, setErrorNama] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State khusus foto
  const [fileFoto, setFileFoto] = useState(null);
  const [previewFoto, setPreviewFoto] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (editData) {
      setNama(editData.nama);
      setKategori(editData.kategori || 'Sayur');
      setLokasi(editData.lokasi);
      const parts = editData.jumlah.split(' ');
      setJumlah(parts[0] || '1');
      setSatuan(parts[1] || 'pcs');
      setFileFoto(null);
      setPreviewFoto(editData.foto_url || '');
    } else {
      setNama('');
      setKategori('Sayur');
      setLokasi('Kulkas');
      setJumlah('1');
      setSatuan('pcs');
      setTglBeli('2026-12-04');
      setTidakTahuExp(true);
      setTglExpManual('');
      setErrorNama('');
      setFileFoto(null);
      setPreviewFoto('');
    }
  }, [editData, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileFoto(file);
    setPreviewFoto(URL.createObjectURL(file));
  };

  const handleRemoveFoto = (e) => {
    e.stopPropagation();
    setFileFoto(null);
    setPreviewFoto('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getEstimation = () => {
    const key = Object.keys(STORAGE_ESTIMATES).find((k) =>
      nama.trim().toLowerCase().includes(k)
    );
    if (!key) return null;
    return STORAGE_ESTIMATES[key][lokasi];
  };

  const estDays = getEstimation();

  const getFormattedExpDate = (daysToAdd) => {
    const baseDate = tglBeli ? new Date(tglBeli) : new Date('2026-12-04');
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    return baseDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getIsoExpDate = (daysToAdd) => {
    const baseDate = tglBeli ? new Date(tglBeli) : new Date('2026-12-04');
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    return baseDate.toISOString().split('T')[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nama.trim()) {
      setErrorNama('Nama bahan wajib diisi');
      return;
    }
    setErrorNama('');
    setIsSubmitting(true);

    let sisaHariFinal = 3;
    if (tidakTahuExp && estDays !== null && estDays >= 0) {
      sisaHariFinal = estDays;
    } else if (tglExpManual) {
      const today = new Date('2026-12-04');
      const exp = new Date(tglExpManual);
      sisaHariFinal = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
    }

    try {
      // Pertahankan foto lama saat edit jika user tidak memilih file baru
      let uploadedFotoUrl = previewFoto && !fileFoto ? previewFoto : null;

      // Upload foto baru ke Supabase Storage jika ada file yang dipilih
      if (fileFoto) {
        const fileExt = fileFoto.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('food-items-images')
          .upload(fileName, fileFoto);

        if (uploadError) {
          throw new Error(`Gagal mengunggah foto: ${uploadError.message}`);
        }

        const { data: urlData } = supabase.storage
          .from('food-items-images')
          .getPublicUrl(fileName);

        uploadedFotoUrl = urlData.publicUrl;
      }

      await onSave({
        id: editData ? editData.id : Date.now(),
        nama: nama.trim(),
        kategori,
        lokasi,
        jumlah: `${jumlah} ${satuan}`,
        jumlahAngka: Number(jumlah),
        satuan,
        tglBeli: getFormattedExpDate(0),
        tglKedaluwarsa: getFormattedExpDate(sisaHariFinal),
        tanggal_kadaluwarsa: getIsoExpDate(sisaHariFinal),
        sisaHari: sisaHariFinal,
        foto_url: uploadedFotoUrl,
      });

      onClose();
    } catch (err) {
      alert(err.message || 'Terjadi kesalahan saat menyimpan bahan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#F8F9F8] z-50 overflow-y-auto max-w-md mx-auto px-5 py-6 animate-sheet-up">
      <div className="flex items-center gap-3 mb-5">
        <button
          type="button"
          onClick={onClose}
          className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {editData ? 'Edit bahan' : 'Tambah bahan'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 pb-8">
        {/* Input tersembunyi untuk pilih gambar */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Kotak Upload & Preview Foto */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="relative border-2 border-dashed border-[#A7D3B9] bg-white rounded-2xl h-36 flex items-center justify-center cursor-pointer hover:bg-emerald-50/40 transition-colors overflow-hidden"
        >
          {previewFoto ? (
            <>
              <img
                src={previewFoto}
                alt="Preview bahan"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={handleRemoveFoto}
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full transition-colors"
                title="Hapus foto"
              >
                <X size={14} />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-gray-500">
              <Camera size={22} className="text-[#2D7A53]" />
              <span className="text-xs font-medium">+ Foto bahan (opsional)</span>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">Nama bahan</label>
          <input
            type="text"
            value={nama}
            onChange={(e) => {
              setNama(e.target.value);
              if (e.target.value.trim()) setErrorNama('');
            }}
            placeholder="Contoh: Tomat, Telur, Ayam..."
            className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-800 focus:outline-none ${
              errorNama
                ? 'border-[#B9382C] focus:border-[#B9382C]'
                : 'border-gray-200 focus:border-[#2D7A53]'
            }`}
          />
          {errorNama && (
            <p className="text-[11px] font-semibold text-[#B9382C] mt-1.5">× {errorNama}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">Kategori</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            >
              <option value="Sayur">Sayur</option>
              <option value="Protein">Protein</option>
              <option value="Susu & Olahan">Susu & Olahan</option>
              <option value="Karbohidrat">Karbohidrat</option>
              <option value="Makanan Matang">Makanan Matang</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">Lokasi</label>
            <select
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            >
              <option value="Kulkas">Kulkas</option>
              <option value="Freezer">Freezer</option>
              <option value="Rak dapur">Rak dapur</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">Jumlah</label>
            <input
              type="number"
              min="1"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">Satuan</label>
            <select
              value={satuan}
              onChange={(e) => setSatuan(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            >
              <option value="pcs">pcs</option>
              <option value="ikat">ikat</option>
              <option value="kg">kg</option>
              <option value="gram">gram</option>
              <option value="liter">liter</option>
              <option value="porsi">porsi</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">Tanggal pembelian</label>
          <input
            type="date"
            value={tglBeli}
            onChange={(e) => setTglBeli(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
          />
        </div>

        <div
          onClick={() => setTidakTahuExp(!tidakTahuExp)}
          className="bg-white p-3.5 rounded-2xl border border-gray-100 flex items-center gap-3 cursor-pointer"
        >
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
              tidakTahuExp ? 'bg-[#2D7A53] text-white' : 'border-2 border-gray-300'
            }`}
          >
            {tidakTahuExp && <Check size={15} strokeWidth={3} />}
          </div>
          <span className="text-xs font-bold text-gray-800">Tidak tahu tanggal kedaluwarsa</span>
        </div>

        {tidakTahuExp ? (
          estDays === -1 ? (
            <div className="bg-[#FADBD8] text-[#A93226] p-4 rounded-2xl text-xs leading-relaxed font-medium">
              ⚠️ Menurut standar FDA, <strong>{nama}</strong> tidak disarankan disimpan di Freezer.
              Silakan pilih Kulkas/Rak dapur atau isi tanggal manual.
            </div>
          ) : estDays !== null ? (
            <div className="bg-[#E3EFE8] text-[#235D3F] p-4 rounded-2xl text-xs leading-relaxed">
              Estimasi masa simpan <strong>{nama.toLowerCase()}</strong> di {lokasi.toLowerCase()}:{' '}
              <strong>
                {estDays === 0 ? '±4 jam (Segera konsumsi)' : `±${estDays} hari`}
              </strong>{' '}
              ({getFormattedExpDate(estDays)})
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#F9EBC3] text-[#7D5611] p-4 rounded-2xl text-xs leading-relaxed">
                Acuan masa simpan jenis bahan ini belum ada. Mohon isi perkiraan tanggal
                kedaluwarsa secara manual.
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Perkiraan tanggal kedaluwarsa
                </label>
                <input
                  type="date"
                  value={tglExpManual}
                  onChange={(e) => setTglExpManual(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
                />
              </div>
            </div>
          )
        ) : (
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Tanggal kedaluwarsa
            </label>
            <input
              type="date"
              value={tglExpManual}
              onChange={(e) => setTglExpManual(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#2D7A53] hover:bg-[#246343] disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm mt-4"
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan'}
        </button>
      </form>
    </div>
  );
}