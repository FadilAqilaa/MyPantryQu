import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function DetailFoodModal({ item, onClose, onTrashClick, onEditClick }) {
  if (!item) return null;

  const isRed = item.sisaHari < 1;
  const isYellow = item.sisaHari >= 1 && item.sisaHari <= 3;

  return (
    <div className="fixed inset-0 bg-[#F8F9F8] z-50 flex flex-col justify-between max-w-md mx-auto px-5 py-6 animate-sheet-up">
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
            >
              <ArrowLeft size={22} />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Detail bahan</h1>
          </div>

          {isRed ? (
            <span className="bg-[#FADBD8] text-[#A93226] text-xs font-semibold px-3 py-1 rounded-full">
              × Kedaluwarsa
            </span>
          ) : isYellow ? (
            <span className="bg-[#F9EBC3] text-[#9A6B16] text-xs font-semibold px-3 py-1 rounded-full">
              ! Segera habis
            </span>
          ) : (
            <span className="bg-[#E3EFE8] text-[#2D7A53] text-xs font-semibold px-3 py-1 rounded-full">
              ✓ Aman
            </span>
          )}
        </div>

        {item.foto_url ? (
          <img
            src={item.foto_url}
            alt={item.nama}
            className="w-full h-44 object-cover rounded-3xl mb-5 border border-gray-100 shadow-sm"
          />
        ) : (
          <div className="w-full h-40 bg-[#E9F2E8] rounded-3xl mb-5 flex items-center justify-center text-[#2D7A53]/40 text-xs font-medium">
            Foto {item.nama}
          </div>
        )}

        <h2 className="text-2xl font-bold text-gray-900">{item.nama}</h2>
        <p className="text-xs text-gray-500 mt-1 mb-5">
          {item.kategori || 'Bahan Makanan'} · {item.jumlah} · {item.lokasi}
        </p>

        <div className="bg-white p-4 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <div className="flex justify-between text-xs mb-2.5">
            <span className="text-gray-500">Dibeli {item.tglBeli || '27 Nov'}</span>
            <span className="font-bold text-gray-900">
              Kedaluwarsa {item.tglKedaluwarsa || '1 Des'}
            </span>
          </div>

          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden mb-3">
            <div
              className={`h-full rounded-full ${
                isRed ? 'bg-[#A93226] w-full' : isYellow ? 'bg-[#D49B27] w-3/4' : 'bg-[#2D7A53] w-1/3'
              }`}
            />
          </div>

          {isRed ? (
            <p className="text-xs font-semibold text-[#A93226] leading-relaxed">
              × Sudah kedaluwarsa hari ini, sebaiknya tidak dikonsumsi.
            </p>
          ) : isYellow ? (
            <p className="text-xs font-semibold text-[#9A6B16] leading-relaxed">
              ! Tersisa {item.sisaHari} hari lagi. Segera olah menjadi masakan!
            </p>
          ) : (
            <p className="text-xs font-semibold text-[#2D7A53] leading-relaxed">
              ✓ Kondisi masih segar ({item.sisaHari} hari lagi).
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2.5 pt-4">
        <button
          onClick={() => onTrashClick(item)}
          className="w-full bg-[#A93226] hover:bg-[#922B21] text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm"
        >
          Buang
        </button>
        <button
          onClick={() => onEditClick(item)}
          className="w-full bg-white hover:bg-gray-50 text-[#2D7A53] border border-gray-200 font-semibold py-3.5 rounded-xl text-sm transition-colors"
        >
          Edit
        </button>
      </div>
    </div>
  );
}