import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Check, Camera, X } from 'lucide-react';
import { supabase } from '../supabaseClient';

const API_URL =
  import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

const getTodayLocalIso = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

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

export default function AddFoodModal({
  isOpen,
  onClose,
  onSave,
  editData = null,
  defaultSatuan = 'pcs',
  defaultLokasi = 'Kulkas',
}) {
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Sayur');
  const [lokasi, setLokasi] = useState(defaultLokasi);
  const [jumlah, setJumlah] = useState('1');
  const [satuan, setSatuan] = useState(defaultSatuan);

  const [tglBeli, setTglBeli] = useState(getTodayLocalIso);
  const [tidakTahuExp, setTidakTahuExp] = useState(true);
  const [tglExpManual, setTglExpManual] = useState('');

  const [masterJenisBahan, setMasterJenisBahan] = useState([]);
  const [errorNama, setErrorNama] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Foto bahan
  const [fileFoto, setFileFoto] = useState(null);
  const [previewFoto, setPreviewFoto] = useState('');
  const fileInputRef = useRef(null);

  // Ambil Master Jenis Bahan dari Backend (FR-08)
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadMasterJenis = async () => {
      try {
        const res = await fetch(`${API_URL}/jenis-bahan`);
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        const list = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
        if (active) {
          setMasterJenisBahan(list);
        }
      } catch {
        // Gunakan fallback lokal jika offline
      }
    };

    loadMasterJenis();
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Reset dan isi form
  useEffect(() => {
    if (!isOpen) return;

    if (editData) {
      setNama(editData.nama || '');
      setKategori(editData.kategori || 'Sayur');
      setLokasi(editData.lokasi || defaultLokasi || 'Kulkas');

      const parts = (editData.jumlah || '1 pcs').split(' ');
      setJumlah(parts[0] || '1');
      setSatuan(editData.satuan || parts[1] || defaultSatuan || 'pcs');

      setFileFoto(null);
      setPreviewFoto(editData.foto_url || '');
      setTglBeli(editData.tanggal_beli || getTodayLocalIso());
      setTidakTahuExp(false);
      setTglExpManual(editData.tanggal_kadaluwarsa || '');
    } else {
      setNama('');
      setKategori('Sayur');
      setLokasi(defaultLokasi || 'Kulkas');
      setJumlah('1');
      setSatuan(defaultSatuan || 'pcs');

      setTglBeli(getTodayLocalIso());
      setTidakTahuExp(true);
      setTglExpManual('');

      setErrorNama('');
      setFileFoto(null);
      setPreviewFoto('');

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [editData, isOpen, defaultSatuan, defaultLokasi]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('File harus berupa gambar.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran foto maksimal 5 MB.');
      return;
    }

    setFileFoto(file);
    setPreviewFoto(URL.createObjectURL(file));
  };

  const handleRemoveFoto = (e) => {
    e.stopPropagation();
    setFileFoto(null);
    setPreviewFoto('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Prioritaskan Master Jenis Bahan dari Database, lalu fallback ke STORAGE_ESTIMATES
  const getMatchedMaster = () => {
    const normalizedName = nama.trim().toLowerCase();
    if (!normalizedName) return null;

    return (
      [...masterJenisBahan]
        .sort((a, b) => (b.nama_jenis || '').length - (a.nama_jenis || '').length)
        .find((item) =>
          normalizedName.includes((item.nama_jenis || '').trim().toLowerCase())
        ) || null
    );
  };

  const matchedMaster = getMatchedMaster();

  const getEstimation = () => {
    if (matchedMaster && typeof matchedMaster.masa_simpan_hari === 'number') {
      return matchedMaster.masa_simpan_hari;
    }

    const normalizedName = nama.trim().toLowerCase();
    const key = Object.keys(STORAGE_ESTIMATES)
      .sort((a, b) => b.length - a.length)
      .find((item) => normalizedName.includes(item));

    if (!key) return null;
    return STORAGE_ESTIMATES[key][lokasi] ?? null;
  };

  const estDays = getEstimation();

  const getBaseDate = () => {
    if (!tglBeli) return new Date();
    const [year, month, day] = tglBeli.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const getFormattedExpDate = (daysToAdd) => {
    const baseDate = getBaseDate();
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    return baseDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getIsoExpDate = (daysToAdd) => {
    const baseDate = getBaseDate();
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    const year = baseDate.getFullYear();
    const month = String(baseDate.getMonth() + 1).padStart(2, '0');
    const day = String(baseDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nama.trim()) {
      setErrorNama('Nama bahan wajib diisi.');
      return;
    }

    if (!jumlah || Number(jumlah) <= 0) {
      alert('Jumlah bahan harus lebih dari 0.');
      return;
    }

    if (!tglBeli) {
      alert('Tanggal pembelian wajib diisi.');
      return;
    }

    let sisaHariFinal = 3;

    if (tidakTahuExp && estDays !== null && estDays >= 0) {
      sisaHariFinal = estDays;
    } else {
      if (!tglExpManual) {
        alert('Silakan isi tanggal kedaluwarsa.');
        return;
      }

      const [year, month, day] = tglExpManual.split('-').map(Number);
      const expiryDate = new Date(year, month - 1, day);
      const purchaseDate = getBaseDate();

      sisaHariFinal = Math.round(
        (expiryDate - purchaseDate) / (1000 * 60 * 60 * 24)
      );

      if (sisaHariFinal < 0) {
        alert('Tanggal kedaluwarsa tidak boleh sebelum tanggal pembelian.');
        return;
      }
    }

    setErrorNama('');
    setIsSubmitting(true);

    try {
      let uploadedFotoUrl = previewFoto && !fileFoto ? previewFoto : null;

      if (fileFoto) {
        const mimeToExt = {
          'image/jpeg': 'jpg',
          'image/jpg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
          'image/heic': 'heic',
          'image/heif': 'heif',
        };

        const rawExt = fileFoto.name?.includes('.')
          ? fileFoto.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
          : '';
        const fileExt = mimeToExt[fileFoto.type] || rawExt || 'jpg';

        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('food-items-images')
          .upload(fileName, fileFoto, {
            contentType: fileFoto.type || 'image/jpeg',
            upsert: false,
          });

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
        tanggal_beli: tglBeli,
        tanggal_pembelian: tglBeli,
        id_jenis_bahan: matchedMaster?.id_jenis_bahan || null,
        tglKedaluwarsa: getFormattedExpDate(sisaHariFinal),
        tanggal_kadaluwarsa: getIsoExpDate(sisaHariFinal),
        sisaHari: sisaHariFinal,
        foto_url: uploadedFotoUrl,
      });

      onClose();
    } catch (error) {
      alert(error.message || 'Terjadi kesalahan saat menyimpan bahan.');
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
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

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
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full"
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
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Nama bahan
          </label>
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
                ? 'border-[#B9382C]'
                : 'border-gray-200 focus:border-[#2D7A53]'
            }`}
          />
          {errorNama && (
            <p className="text-[11px] font-semibold text-[#B9382C] mt-1.5">
              × {errorNama}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Kategori
            </label>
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
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Lokasi
            </label>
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
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Jumlah
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Satuan
            </label>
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
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Tanggal pembelian
          </label>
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
              tidakTahuExp
                ? 'bg-[#2D7A53] text-white'
                : 'border-2 border-gray-300'
            }`}
          >
            {tidakTahuExp && <Check size={15} strokeWidth={3} />}
          </div>
          <span className="text-xs font-bold text-gray-800">
            Tidak tahu tanggal kedaluwarsa
          </span>
        </div>

        {tidakTahuExp ? (
          estDays === -1 ? (
            <div className="bg-[#FADBD8] text-[#A93226] p-4 rounded-2xl text-xs leading-relaxed font-medium">
              ⚠️ Bahan ini tidak disarankan disimpan di lokasi tersebut.
              Silakan pilih lokasi lain atau isi tanggal kedaluwarsa manual.
            </div>
          ) : estDays !== null ? (
            <div className="bg-[#E3EFE8] text-[#235D3F] p-4 rounded-2xl text-xs leading-relaxed">
              Estimasi masa simpan <strong>{nama.toLowerCase()}</strong>
              {matchedMaster ? ` (standar ${matchedMaster.nama_jenis})` : ` di ${lokasi.toLowerCase()}`}:{' '}
              <strong>
                {estDays === 0
                  ? '±4 jam (Segera konsumsi)'
                  : `±${estDays} hari`}
              </strong>{' '}
              ({getFormattedExpDate(estDays)})
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#F9EBC3] text-[#7D5611] p-4 rounded-2xl text-xs leading-relaxed">
                Acuan masa simpan jenis bahan ini belum tersedia.
                Mohon isi perkiraan tanggal kedaluwarsa secara manual.
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Perkiraan tanggal kedaluwarsa
                </label>
                <input
                  type="date"
                  value={tglExpManual}
                  min={tglBeli}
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
              min={tglBeli}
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