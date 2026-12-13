import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function NotificationModal({
  isOpen,
  onClose,
  items = [],
  notifEnabled = false,
}) {
  const [readIds, setReadIds] = useState([]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const todayNotifs = items.filter((i) => i.sisaHari <= 1);
  const yesterdayNotifs = items.filter((i) => i.sisaHari === 2);
  const allActiveNotifs = [...todayNotifs, ...yesterdayNotifs];

  const markAsRead = (id) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const markAllAsRead = () => {
    setReadIds(allActiveNotifs.map((i) => i.id));
  };

  const unreadCount = allActiveNotifs.filter((i) => !readIds.includes(i.id)).length;

  return (
    <div
      onClick={() => onClose?.()}
      className="fixed inset-0 bg-[#F8F9F8] z-50 overflow-y-auto max-w-md mx-auto px-5 py-6 animate-sheet-up"
    >
      <div onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
            >
              <ArrowLeft size={22} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notifikasi</h1>
              <p className="text-xs text-gray-500">{unreadCount} belum dibaca</p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-gray-200 text-gray-800 hover:bg-gray-100"
            >
              Tandai semua dibaca
            </button>
          )}
        </div>

        {!notifEnabled && (
          <div className="bg-[#F9EBC3] text-[#7D5611] p-4 rounded-2xl text-xs leading-relaxed mb-6 font-medium">
            ! Izin notifikasi nonaktif. Indikator warna tetap diperbarui, tapi peringatan tidak
            terkirim ke perangkat.
          </div>
        )}

        <h2 className="text-sm font-bold text-gray-900 mb-3">Hari ini</h2>
        <div className="space-y-3 mb-6">
          {todayNotifs.length === 0 ? (
            <p className="text-xs text-gray-500">Tidak ada notifikasi hari ini.</p>
          ) : (
            todayNotifs.map((item) => {
              const isRed = item.sisaHari < 1;
              const isRead = readIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 ${
                    isRead ? 'bg-gray-50 opacity-80' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#E9F2E8] shrink-0" />
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">
                        {isRed
                          ? `${item.nama} kedaluwarsa`
                          : `${item.nama} ${item.sisaHari} hari lagi`}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">{item.lokasi} · 07.00</p>
                      {!isRead && (
                        <button
                          type="button"
                          onClick={() => markAsRead(item.id)}
                          className="mt-1.5 text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          Tandai sudah dibaca
                        </button>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full shrink-0 ${
                      isRed
                        ? 'bg-[#FADBD8] text-[#A93226]'
                        : 'bg-[#F9EBC3] text-[#9A6B16]'
                    }`}
                  >
                    {isRed ? '× Merah' : '! Kuning'}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {yesterdayNotifs.length > 0 && (
          <>
            <h2 className="text-sm font-bold text-gray-900 mb-3">Kemarin</h2>
            <div className="space-y-3">
              {yesterdayNotifs.map((item) => {
                const isRead = readIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 ${
                      isRead ? 'bg-gray-50 opacity-80' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#E9F2E8] shrink-0" />
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          {item.nama} {item.sisaHari} hari lagi
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">{item.lokasi} · 07.00</p>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => markAsRead(item.id)}
                            className="mt-1.5 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            Tandai sudah dibaca
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="bg-[#F9EBC3] text-[#9A6B16] text-[11px] font-semibold px-3 py-1 rounded-full shrink-0">
                      ! Kuning
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}