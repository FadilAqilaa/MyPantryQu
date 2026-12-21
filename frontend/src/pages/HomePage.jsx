import React from 'react';
import { Leaf, Check, Plus, Clock, AlertTriangle, ChevronRight, Utensils } from 'lucide-react';

export default function HomePage({
  user,
  items = [],
  serverRecipes = [],
  customRecipes = [],
  onOpenAddModal,
  onSelectRecipe,
}) {
  const amanCount = items.filter((item) => item.sisaHari > 3).length;
  const segeraCount = items.filter((item) => item.sisaHari > 0 && item.sisaHari <= 3).length;
  const lewatCount = items.filter((item) => item.sisaHari <= 0).length;

  const urgentItems = [...items]
    .filter((item) => item.sisaHari <= 3)
    .sort((a, b) => a.sisaHari - b.sisaHari);

  const namaDepan = user?.nama ? user.nama.trim().split(' ')[0] : 'Pengguna';

  // Cari resep asli yang cocok dengan bahan zona kuning (1-3 hari), lalu semua bahan yang dimiliki
  const yellowNames = items
    .filter((i) => i.sisaHari >= 1 && i.sisaHari <= 3)
    .map((i) => (i.nama || '').toLowerCase().trim())
    .filter(Boolean);

  const allInventoryNames = items
    .map((i) => (i.nama || '').toLowerCase().trim())
    .filter(Boolean);

  const combinedRecipes = [
    ...serverRecipes,
    ...customRecipes.filter(
      (cr) =>
        !serverRecipes.some(
          (sr) => (sr.nama || '').toLowerCase() === (cr.nama || '').toLowerCase()
        )
    ),
  ];

  const yellowMatch =
    yellowNames.length > 0
      ? combinedRecipes.find((resep) =>
          (resep.bahanUtama || []).some((b) =>
            yellowNames.some((yn) => yn.includes(b) || b.includes(yn))
          )
        ) || null
      : null;

  const inventoryMatch =
    allInventoryNames.length > 0
      ? combinedRecipes.find((resep) =>
          (resep.bahanUtama || []).some((b) =>
            allInventoryNames.some((inv) => inv.includes(b) || b.includes(inv))
          )
        ) || null
      : null;

  const anyMatch = yellowMatch || inventoryMatch;
  const isUsingYellow = Boolean(yellowMatch);

  return (
    <div className="pb-24 px-5 pt-7">
      {/* Header Sapaan Dinamis */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs text-gray-500 font-medium">Selamat pagi,</p>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Halo, {namaDepan}
          </h1>
        </div>
        <div className="w-11 h-11 bg-[#2D7A53] rounded-xl flex items-center justify-center relative shadow-sm">
          <Leaf className="text-white" size={22} />
          <Check className="text-[#2D7A53] absolute" size={10} strokeWidth={3.5} />
          <span className="w-2 h-2 bg-[#A7E399] rounded-full absolute bottom-2 right-2"></span>
        </div>
      </div>

      {/* Kartu Ringkasan Total Bahan */}
      <div className="bg-[#2D7A53] rounded-3xl p-5 text-white shadow-md mb-6">
        <p className="text-xs text-emerald-100 font-medium">Total bahan makanan</p>
        <p className="text-4xl font-bold my-2">{items.length}</p>

        <div className="flex flex-wrap gap-2 mt-3">
          <span className="px-3 py-1 rounded-full bg-white text-[#2D7A53] text-xs font-semibold">
            ✓ {amanCount} aman
          </span>
          <span className="px-3 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-semibold">
            ! {segeraCount} segera
          </span>
          <span className="px-3 py-1 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold">
            × {lewatCount} lewat
          </span>
        </div>
      </div>

      {/* Daftar Segera Kedaluwarsa */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-gray-800">Segera kedaluwarsa</h2>
          <button
            onClick={onOpenAddModal}
            className="text-xs font-semibold text-[#2D7A53] flex items-center gap-1 hover:underline"
          >
            <Plus size={14} /> Tambah
          </button>
        </div>

        {urgentItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-5 text-center border border-gray-100">
            <p className="text-xs text-gray-500">
              {items.length === 0
                ? 'Belum ada bahan makanan. Yuk tambahkan bahan pertamamu!'
                : 'Semua bahan makanan masih dalam kondisi aman.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {urgentItems.map((item) => {
              const isToday = item.sisaHari <= 0;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm border border-gray-100"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#E8F3ED] flex items-center justify-center text-[#2D7A53] font-bold text-sm">
                      {item.nama.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800">{item.nama}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {item.jumlah} · {item.lokasi}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                        : 'bg-[#FEF3C7] text-[#B45309]'
                    }`}
                  >
                    {isToday ? '× Hari ini' : `! ${item.sisaHari} hari lagi`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rekomendasi Resep Cepat Dinamis */}
      <div>
        <h2 className="text-base font-bold text-gray-800 mb-3">Resep untuk bahanmu</h2>
        <div
          onClick={onSelectRecipe}
          className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm border border-gray-100 cursor-pointer hover:border-[#2D7A53]/40 transition-all"
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isUsingYellow
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#E8F3ED] text-[#2D7A53]'
              }`}
            >
              {isUsingYellow ? <AlertTriangle size={20} /> : <Utensils size={20} />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-800">
                {anyMatch
                  ? anyMatch.nama
                  : items.length === 0
                  ? 'Belum ada rekomendasi resep'
                  : 'Belum ada resep yang cocok'}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                {anyMatch ? (
                  <>
                    <Clock size={12} />{' '}
                    {`${anyMatch.waktu || '15 menit'} · ${
                      isUsingYellow
                        ? 'Pakai bahan segera kedaluwarsa'
                        : 'Sesuai stok di dapurmu'
                    }`}
                  </>
                ) : items.length === 0 ? (
                  'Tambahkan bahan dulu agar kami bisa carikan resep'
                ) : (
                  'Ketuk untuk melihat semua resep yang tersedia'
                )}
              </p>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#2D7A53] text-white flex items-center justify-center shrink-0">
            <ChevronRight size={18} />
          </div>
        </div>
      </div>
    </div>
  );
}