import React from 'react';
import { Leaf, Check, Plus } from 'lucide-react';

export default function HomePage({ user, items, onOpenAddModal, onSelectRecipe }) {
  const totalItems = items.length;
  const amanCount = items.filter((i) => i.sisaHari > 3).length;
  const segeraCount = items.filter((i) => i.sisaHari >= 1 && i.sisaHari <= 3).length;
  const lewatCount = items.filter((i) => i.sisaHari < 1).length;

  const urgentItems = items
    .filter((i) => i.sisaHari <= 3)
    .sort((a, b) => a.sisaHari - b.sisaHari)
    .slice(0, 3);

  return (
    <div className="pb-24 px-5 pt-7">
      <div className="flex justify-between items-center mb-5">
        <div>
          <p className="text-xs text-gray-500">Selamat pagi,</p>
          <h1 className="text-2xl font-bold text-gray-900">Halo, {user?.name || 'Faris'}</h1>
        </div>
        <div className="w-11 h-11 bg-[#2D7A53] rounded-xl flex items-center justify-center relative shadow-sm">
          <Leaf className="text-white" size={22} />
          <Check className="text-[#2D7A53] absolute" size={10} strokeWidth={3} />
          <span className="w-1.5 h-1.5 bg-[#A7E399] rounded-full absolute bottom-2 right-2"></span>
        </div>
      </div>

      <div className="bg-[#2D7A53] rounded-2xl p-5 text-white shadow-sm mb-6">
        <p className="text-xs text-emerald-100 font-medium">Total bahan makanan</p>
        <p className="text-4xl font-bold my-1.5">{totalItems}</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="bg-white text-[#2D7A53] text-[11px] font-semibold px-3 py-1 rounded-full">
            ✓ {amanCount} aman
          </span>
          <span className="bg-[#F9EBC3] text-[#9A6B16] text-[11px] font-semibold px-3 py-1 rounded-full">
            ! {segeraCount} segera
          </span>
          <span className="bg-[#FADBD8] text-[#A93226] text-[11px] font-semibold px-3 py-1 rounded-full">
            × {lewatCount} lewat
          </span>
        </div>
      </div>

      <h2 className="text-base font-bold text-gray-900 mb-3">Segera kedaluwarsa</h2>
      <div className="space-y-3 mb-6">
        {urgentItems.length === 0 ? (
          <p className="text-xs text-gray-400 bg-white p-4 rounded-2xl text-center">
            Semua bahan makananmu masih aman!
          </p>
        ) : (
          urgentItems.map((item) => {
            const isRed = item.sisaHari < 1;
            return (
              <div
                key={item.id}
                className="bg-white p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#E9F2E8] flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{item.nama}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.jumlah} · {item.lokasi}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold px-3 py-1 rounded-full ${
                    isRed
                      ? 'bg-[#FADBD8] text-[#A93226]'
                      : 'bg-[#F9EBC3] text-[#9A6B16]'
                  }`}
                >
                  {isRed ? '× Hari ini' : `! ${item.sisaHari} hari lagi`}
                </span>
              </div>
            );
          })
        )}
      </div>

      <h2 className="text-base font-bold text-gray-900 mb-3">Resep untuk bahanmu</h2>
      <div
        onClick={onSelectRecipe}
        className="bg-white p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center gap-3.5 cursor-pointer hover:bg-gray-50 transition-colors"
      >
        <div className="w-12 h-12 rounded-xl bg-[#C6EA8D] flex-shrink-0" />
        <div>
          <h3 className="text-sm font-bold text-gray-900">Omelet Bayam Keju</h3>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
            15 menit · Mudah · Pakai bahan segera kedaluwarsa
          </p>
        </div>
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
