import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function NotificationModal({ isOpen, onClose, items, notifEnabled = false }) {
  if (!isOpen) return null;

  const todayNotifs = items.filter((i) => i.sisaHari <= 1);
  const yesterdayNotifs = items.filter((i) => i.sisaHari === 2);

  return (
    <div className="fixed inset-0 bg-[#F8F9F8] z-50 overflow-y-auto max-w-md mx-auto px-5 py-6 animate-sheet-up">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={onClose}
          className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Notifikasi</h1>
      </div>

      {!notifEnabled && (
        <div className="bg-[#F9EBC3] text-[#7D5611] p-4 rounded-2xl text-xs leading-relaxed mb-6 font-medium">
          ! Izin notifikasi nonaktif. Indikator warna tetap diperbarui, tapi peringatan tidak
          terkirim ke perangkat.
        </div>
      )}

      <h2 className="text-sm font-bold text-gray-900 mb-3">Hari ini</h2>
      <div className="space-y-3 mb-6">
        {todayNotifs.map((item) => {
          const isRed = item.sisaHari < 1;
          return (
            <div
              key={item.id}
              className="bg-white p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#E9F2E8]" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    {isRed ? `${item.nama} kedaluwarsa` : `${item.nama} ${item.sisaHari} hari lagi`}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{item.lokasi} · 07.00</p>
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold px-3 py-1 rounded-full ${
                  isRed ? 'bg-[#FADBD8] text-[#A93226]' : 'bg-[#F9EBC3] text-[#9A6B16]'
                }`}
              >
                {isRed ? '× Merah' : '! Kuning'}
              </span>
            </div>
          );
        })}
      </div>

      {yesterdayNotifs.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-gray-900 mb-3">Kemarin</h2>
          <div className="space-y-3">
            {yesterdayNotifs.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#E9F2E8]" />
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {item.nama} {item.sisaHari} hari lagi
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">{item.lokasi} · 07.00</p>
                  </div>
                </div>
                <span className="bg-[#F9EBC3] text-[#9A6B16] text-[11px] font-semibold px-3 py-1 rounded-full">
                  ! Kuning
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}