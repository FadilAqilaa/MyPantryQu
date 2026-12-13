import React, { useState } from 'react';
import { Plus, ChevronDown, Package } from 'lucide-react';

export default function InventarisPage({ items, onOpenAddModal, onSelectItem }) {
  const [search, setSearch] = useState('');
  const [filterLokasi, setFilterLokasi] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');

  const filteredItems = items.filter((item) => {
    const matchSearch = item.nama.toLowerCase().includes(search.toLowerCase());
    const matchLokasi = filterLokasi === 'Semua' || item.lokasi === filterLokasi;
    let matchStatus = true;
    if (filterStatus === 'Aman') matchStatus = item.sisaHari > 3;
    if (filterStatus === 'Segera') matchStatus = item.sisaHari >= 1 && item.sisaHari <= 3;
    if (filterStatus === 'Kedaluwarsa') matchStatus = item.sisaHari < 1;
    return matchSearch && matchLokasi && matchStatus;
  });

  const renderBadge = (sisaHari) => {
    if (sisaHari < 1) {
      return (
        <span className="bg-[#FADBD8] text-[#A93226] text-[11px] font-semibold px-3 py-1 rounded-full">
          × Kedaluwarsa hari ini
        </span>
      );
    }
    if (sisaHari <= 3) {
      return (
        <span className="bg-[#F9EBC3] text-[#9A6B16] text-[11px] font-semibold px-3 py-1 rounded-full">
          ! {sisaHari} hari lagi
        </span>
      );
    }
    return (
      <span className="bg-[#E3EFE8] text-[#2D7A53] text-[11px] font-semibold px-3 py-1 rounded-full">
        ✓ {sisaHari} hari lagi
      </span>
    );
  };

  return (
    <div className="pb-24 px-5 pt-7">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">Inventaris</h1>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari bahan..."
        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53] mb-3.5"
      />

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        <button
          onClick={() => {
            setFilterLokasi('Semua');
            setFilterStatus('Semua');
          }}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 transition-colors ${
            filterLokasi === 'Semua' && filterStatus === 'Semua'
              ? 'bg-[#2D7A53] text-white'
              : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          Semua
        </button>

        <div className="relative flex-shrink-0">
          <select
            value={filterLokasi}
            onChange={(e) => setFilterLokasi(e.target.value)}
            className="appearance-none bg-white border border-gray-200 text-gray-700 text-xs font-semibold pl-3.5 pr-7 py-1.5 rounded-full focus:outline-none focus:border-[#2D7A53]"
          >
            <option value="Semua">Lokasi</option>
            <option value="Kulkas">Kulkas</option>
            <option value="Freezer">Freezer</option>
            <option value="Rak dapur">Rak dapur</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-2 text-gray-500 pointer-events-none" />
        </div>

        <div className="relative flex-shrink-0">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="appearance-none bg-white border border-gray-200 text-gray-700 text-xs font-semibold pl-3.5 pr-7 py-1.5 rounded-full focus:outline-none focus:border-[#2D7A53]"
          >
            <option value="Semua">Status</option>
            <option value="Aman">Aman (Hijau)</option>
            <option value="Segera">Segera (Kuning)</option>
            <option value="Kedaluwarsa">Kedaluwarsa (Merah)</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-2 text-gray-500 pointer-events-none" />
        </div>
      </div>

      <div className="space-y-3">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectItem(item)}
            className="bg-white p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              {item.foto_url ? (
                <img
                  src={item.foto_url}
                  alt={item.nama}
                  className="w-12 h-12 rounded-xl object-cover flex-shrink-0 border border-gray-100"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#E9F2E8] text-[#2D7A53] flex items-center justify-center flex-shrink-0">
                  <Package size={20} />
                </div>
              )}
              <div>
                <h3 className="text-sm font-bold text-gray-900">{item.nama}</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {item.jumlah} · {item.lokasi}
                </p>
              </div>
            </div>
            {renderBadge(item.sisaHari)}
          </div>
        ))}
      </div>

      <button
        onClick={onOpenAddModal}
        className="fixed bottom-20 right-5 md:right-[calc(50%-204px)] w-14 h-14 bg-[#2D7A53] hover:bg-[#246343] text-white rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 z-30"
        title="Tambah Bahan Makanan"
      >
        <Plus size={26} />
      </button>
    </div>
  );
}