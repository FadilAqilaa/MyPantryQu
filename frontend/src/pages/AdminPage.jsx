import React, { useState } from 'react';
import { Leaf, Check, ArrowLeft } from 'lucide-react';

const INITIAL_FOOD_STANDARDS = [
  { id: 1, jenis: 'Telur', kategori: 'Protein', masaSimpan: '21 hari' },
  { id: 2, jenis: 'Susu', kategori: 'Minuman', masaSimpan: '7 hari' },
  { id: 3, jenis: 'Bayam', kategori: 'Sayur', masaSimpan: '3 hari' },
  { id: 4, jenis: 'Beras', kategori: 'Bahan pokok', masaSimpan: '180 hari' },
];

export default function AdminPage({ onBackToUserApp }) {
  const [activeMenu, setActiveMenu] = useState('jenis_bahan');
  const [foodStandards, setFoodStandards] = useState(INITIAL_FOOD_STANDARDS);

  const handleAddStandard = () => {
    const jenis = window.prompt('Nama jenis bahan (contoh: Daging Ayam):');
    if (!jenis) return;
    const kategori = window.prompt('Kategori (Protein / Sayur / Minuman / Bahan pokok):', 'Protein');
    const masaSimpan = window.prompt('Estimasi masa simpan standar FDA (contoh: 2 hari):', '2 hari');
    if (jenis && kategori && masaSimpan) {
      setFoodStandards((prev) => [
        ...prev,
        { id: Date.now(), jenis, kategori, masaSimpan },
      ]);
    }
  };

  const handleEditStandard = (item) => {
    const masaSimpan = window.prompt(`Ubah masa simpan untuk ${item.jenis}:`, item.masaSimpan);
    if (masaSimpan && masaSimpan.trim()) {
      setFoodStandards((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, masaSimpan: masaSimpan.trim() } : row))
      );
    }
  };

  const handleDeleteStandard = (id) => {
    if (window.confirm('Hapus acuan jenis bahan ini?')) {
      setFoodStandards((prev) => prev.filter((row) => row.id !== id));
    }
  };

  const sidebarItems = [
    { id: 'resep_bawaan', label: 'Resep bawaan' },
    { id: 'jenis_bahan', label: 'Jenis bahan' },
    { id: 'info_sampah', label: 'Info pemilahan sampah' },
    { id: 'data_pengguna', label: 'Data pengguna' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9F8] flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-100 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-[#2D7A53] rounded-xl flex items-center justify-center relative">
              <Leaf className="text-white" size={20} />
              <Check className="text-[#2D7A53] absolute" size={9} strokeWidth={3} />
            </div>
            <span className="text-xl font-bold text-gray-900">Admin</span>
          </div>

          <nav className="space-y-2.5">
            {sidebarItems.map((menu) => (
              <button
                key={menu.id}
                onClick={() => setActiveMenu(menu.id)}
                className={`w-full text-left px-4 py-2.5 rounded-full text-xs font-semibold transition-colors ${
                  activeMenu === menu.id
                    ? 'bg-[#2D7A53] text-white'
                    : 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-50'
                }`}
              >
                {menu.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={onBackToUserApp}
          className="mt-8 flex items-center gap-2 text-xs font-semibold text-[#2D7A53] hover:underline"
        >
          <ArrowLeft size={15} /> Kembali ke Aplikasi User
        </button>
      </aside>

      <main className="flex-1 p-6 md:p-10">
        {activeMenu === 'jenis_bahan' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Jenis bahan makanan</h1>
                <p className="text-xs text-gray-500 mt-1">
                  Acuan estimasi masa simpan otomatis di aplikasi pengguna (FR-08).
                </p>
              </div>
              <button
                onClick={handleAddStandard}
                className="bg-[#2D7A53] hover:bg-[#246343] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-sm"
              >
                + Tambah jenis bahan
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500">
                    <th className="py-4 px-6 font-medium">Jenis</th>
                    <th className="py-4 px-6 font-medium">Kategori</th>
                    <th className="py-4 px-6 font-medium">Masa simpan</th>
                    <th className="py-4 px-6 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {foodStandards.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/60">
                      <td className="py-4 px-6 font-medium text-gray-900">{row.jenis}</td>
                      <td className="py-4 px-6 text-gray-700">{row.kategori}</td>
                      <td className="py-4 px-6 text-gray-700">{row.masaSimpan}</td>
                      <td className="py-4 px-6 text-xs font-semibold">
                        <button
                          onClick={() => handleEditStandard(row)}
                          className="text-[#2D7A53] hover:underline"
                        >
                          Ubah
                        </button>
                        <span className="text-gray-300 mx-1.5">·</span>
                        <button
                          onClick={() => handleDeleteStandard(row.id)}
                          className="text-[#A93226] hover:underline"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeMenu === 'resep_bawaan' && (
          <div className="bg-white p-6 rounded-2xl shadow-sm">
            <h1 className="text-xl font-bold text-gray-900 mb-2">Kelola Resep Bawaan (UC-07)</h1>
            <p className="text-xs text-gray-500">
              Daftar resep sistem: Telur Dadar Susu, Bubur Susu Telur, Omelet Bayam Keju.
            </p>
          </div>
        )}

        {activeMenu === 'info_sampah' && (
          <div className="bg-white p-6 rounded-2xl shadow-sm">
            <h1 className="text-xl font-bold text-gray-900 mb-2">Info Pemilahan Sampah (UC-09)</h1>
            <p className="text-xs text-gray-500">
              Panduan default: Organik (Tempat sampah hijau / kompos) & Anorganik (Kemasan dibilas masuk tempat sampah kuning).
            </p>
          </div>
        )}

        {activeMenu === 'data_pengguna' && (
          <div className="bg-white p-6 rounded-2xl shadow-sm">
            <h1 className="text-xl font-bold text-gray-900 mb-2">Data Pengguna Terdaftar (UC-10)</h1>
            <p className="text-xs text-gray-500">1. Farissel (Faris@student.upi.edu) — Status: Aktif</p>
          </div>
        )}
      </main>
    </div>
  );
}
