import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

export default function ProfilPage({ user, onUpdateUser, onOpenNotif, onOpenAdmin, onLogout }) {
  const [peringatanExp, setPeringatanExp] = useState(true);
  const [ingatkanHari, setIngatkanHari] = useState('3 hari sebelum kedaluwarsa');
  const [izinNotif, setIzinNotif] = useState(true);
  const [satuanDefault, setSatuanDefault] = useState('pcs');
  const [lokasiDefault, setLokasiDefault] = useState('Kulkas');

  const handleEditName = () => {
    const newName = window.prompt('Ubah nama tampilan:', user?.name || 'Kelompok 6');
    if (newName && newName.trim()) {
      onUpdateUser({ ...user, name: newName.trim() });
    }
  };

  const toggleSatuan = () => {
    const list = ['pcs', 'ikat', 'kg', 'gram', 'liter', 'porsi'];
    const next = list[(list.indexOf(satuanDefault) + 1) % list.length];
    setSatuanDefault(next);
  };

  const toggleLokasi = () => {
    const list = ['Kulkas', 'Freezer', 'Rak dapur'];
    const next = list[(list.indexOf(lokasiDefault) + 1) % list.length];
    setLokasiDefault(next);
  };

  const toggleIngatkan = () => {
    const list = [
      '1 hari sebelum kedaluwarsa',
      '2 hari sebelum kedaluwarsa',
      '3 hari sebelum kedaluwarsa',
    ];
    const next = list[(list.indexOf(ingatkanHari) + 1) % list.length];
    setIngatkanHari(next);
  };

  const initialLetter = (user?.name || 'K').charAt(0).toUpperCase();

  return (
    <div className="pb-24 px-5 pt-7">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">Profil</h1>

      {/* Kartu Identitas User */}
      <div className="bg-white p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[#2D7A53] text-white font-bold text-lg flex items-center justify-center">
            {initialLetter}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-gray-900">{user?.name || 'Kelompok 6'}</h2>
              {user?.role === 'admin' && (
                <span className="bg-[#E3EFE8] text-[#2D7A53] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Admin
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">{user?.email || 'kelompok6@student.upi.edu'}</p>
          </div>
        </div>
        <button
          onClick={handleEditName}
          className="px-4 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-800 hover:bg-gray-50"
        >
          Edit
        </button>
      </div>

      {/* Seksi Notifikasi */}
      <h3 className="text-sm font-bold text-gray-900 mb-2.5">Notifikasi</h3>
      <div className="bg-white rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] divide-y divide-gray-100 mb-6">
        <div className="p-4 flex items-center justify-between">
          <span className="text-xs font-bold text-gray-800">Peringatan kedaluwarsa</span>
          <button
            type="button"
            onClick={() => setPeringatanExp(!peringatanExp)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
              peringatanExp ? 'bg-[#2D7A53]' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                peringatanExp ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div
          onClick={toggleIngatkan}
          className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div>
            <p className="text-xs font-bold text-gray-800">Ingatkan sebelum</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{ingatkanHari}</p>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>

        <div className="p-4 flex items-center justify-between">
          <span className="text-xs font-bold text-gray-800">Izin notifikasi perangkat</span>
          <button
            type="button"
            onClick={() => setIzinNotif(!izinNotif)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
              izinNotif ? 'bg-[#2D7A53]' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                izinNotif ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div
          onClick={onOpenNotif}
          className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <span className="text-xs font-bold text-[#2D7A53]">Lihat riwayat notifikasi</span>
          <ChevronRight size={16} className="text-[#2D7A53]" />
        </div>
      </div>

      {/* Seksi Preferensi */}
      <h3 className="text-sm font-bold text-gray-900 mb-2.5">Preferensi</h3>
      <div className="bg-white rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] divide-y divide-gray-100 mb-6">
        <div
          onClick={toggleSatuan}
          className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div>
            <p className="text-xs font-bold text-gray-800">Satuan default</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{satuanDefault}</p>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>

        <div
          onClick={toggleLokasi}
          className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div>
            <p className="text-xs font-bold text-gray-800">Lokasi penyimpanan default</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{lokasiDefault}</p>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>
      </div>

      {/* Seksi Akun & Akses Dashboard Admin (Khusus Role Admin) */}
      <h3 className="text-sm font-bold text-gray-900 mb-2.5">Akun</h3>
      <div className="bg-white rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] divide-y divide-gray-100 mb-5">
        <div
          onClick={() => alert('Pengaturan ubah password akan terhubung ke API Backend.')}
          className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div>
            <p className="text-xs font-bold text-gray-800">Pengaturan akun</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Ubah password, hapus akun</p>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>

        {user?.role === 'admin' && (
          <div
            onClick={onOpenAdmin}
            className="p-4 flex items-center justify-between cursor-pointer hover:bg-emerald-50/50"
          >
            <div>
              <p className="text-xs font-bold text-[#2D7A53]">Buka Dashboard Admin (Web)</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Kelola acuan FDA, resep & pengguna</p>
            </div>
            <ChevronRight size={16} className="text-[#2D7A53]" />
          </div>
        )}
      </div>

      {/* Tombol Keluar */}
      <button
        onClick={onLogout}
        className="w-full py-3.5 rounded-2xl bg-white border border-red-200 text-[#A93226] font-bold text-sm hover:bg-red-50 transition-colors"
      >
        Keluar
      </button>
    </div>
  );
}