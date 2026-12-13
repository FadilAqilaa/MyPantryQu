
import React from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Inbox,
} from 'lucide-react';

export default function NotificationModal({
  isOpen,
  onClose,
  notifications = [],
  loading = false,
  error = '',
  notifEnabled = true,
  onMarkRead,
  onMarkAllRead,
  onRefresh,
}) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter(
    (item) => item.status === 'belum_dibaca'
  ).length;

  const today = new Date().toLocaleDateString('en-CA');

  const todayNotifications = notifications.filter(
    (item) => item.tanggal === today
  );

  const olderNotifications = notifications.filter(
    (item) => item.tanggal !== today
  );

  const formatDate = (dateValue) => {
    if (!dateValue) return '-';

    return new Date(`${dateValue}T00:00:00`).toLocaleDateString(
      'id-ID',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    );
  };

  const getNotificationStyle = (message) => {
    const lower = (message || '').toLowerCase();

    if (lower.includes('kedaluwarsa')) {
      return {
        icon: AlertTriangle,
        bg: 'bg-red-100',
        color: 'text-red-600',
        label: 'Peringatan',
        badge: 'bg-red-100 text-red-700',
      };
    }

    if (lower.includes('resep')) {
      return {
        icon: CheckCircle2,
        bg: 'bg-green-100',
        color: 'text-green-600',
        label: 'Rekomendasi',
        badge: 'bg-green-100 text-green-700',
      };
    }

    return {
      icon: Bell,
      bg: 'bg-yellow-100',
      color: 'text-yellow-600',
      label: 'Informasi',
      badge: 'bg-yellow-100 text-yellow-700',
    };
  };

  const renderNotification = (item) => {
    const style = getNotificationStyle(item.pesan);
    const Icon = style.icon;

    const isRead = item.status === 'dibaca';

    return (
      <div
        key={item.id_notification}
        className={`bg-white p-4 rounded-2xl border flex gap-3 items-start ${
          isRead
            ? 'border-gray-100 opacity-70'
            : 'border-green-100 shadow-sm'
        }`}
      >
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${style.bg}`}
        >
          <Icon size={21} className={style.color} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between gap-2 items-start">
            <span className="text-sm font-bold text-gray-900">
              {style.label}
            </span>

            {!isRead && (
              <span className="w-2 h-2 rounded-full bg-green-500 shrink-0 mt-1" />
            )}
          </div>

          <p className="text-sm text-gray-700 mt-1 leading-relaxed">
            {item.pesan}
          </p>

          <p className="text-xs text-gray-400 mt-2">
            {formatDate(item.tanggal)}
          </p>

          {!isRead && (
            <button
              type="button"
              onClick={() => onMarkRead?.(item.id_notification)}
              className="text-xs font-semibold text-green-700 mt-3 hover:text-green-900"
            >
              Tandai sudah dibaca
            </button>
          )}

          {isRead && (
            <span className="text-xs text-gray-400 mt-3 inline-block">
              Sudah dibaca
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-[#F8F9F8] z-50 overflow-y-auto max-w-md mx-auto px-5 py-6 animate-sheet-up">

      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 -ml-2 rounded-full hover:bg-gray-200 text-gray-800"
          >
            <ArrowLeft size={22} />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Notifikasi
            </h1>

            <p className="text-xs text-gray-500">
              {unreadCount} belum dibaca
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="p-2 rounded-full hover:bg-gray-200 text-gray-600"
          title="Muat ulang"
        >
          <RefreshCw
            size={19}
            className={loading ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {/* STATUS PENGINGAT */}
      {!notifEnabled && (
        <div className="bg-yellow-100 text-yellow-800 p-4 rounded-2xl text-xs leading-relaxed mb-5">
          Pengingat kedaluwarsa sedang dinonaktifkan.
          Riwayat notifikasi yang sudah tersimpan tetap dapat dilihat.
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-5">
          <p className="text-sm font-semibold">
            Gagal memuat notifikasi
          </p>

          <p className="text-xs mt-1">
            {error}
          </p>

          <button
            onClick={onRefresh}
            className="text-xs font-bold underline mt-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* TOMBOL BACA SEMUA */}
      {unreadCount > 0 && (
        <div className="flex justify-end mb-5">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="flex items-center gap-2 text-xs font-semibold text-green-700"
          >
            <CheckCheck size={16} />
            Tandai semua dibaca
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading && notifications.length === 0 && (
        <div className="py-16 text-center">
          <RefreshCw
            size={28}
            className="animate-spin mx-auto text-green-600"
          />

          <p className="text-sm text-gray-500 mt-4">
            Memuat notifikasi...
          </p>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && notifications.length === 0 && !error && (
        <div className="py-20 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <Inbox size={30} className="text-green-600" />
          </div>

          <h2 className="font-bold text-gray-800 mt-5">
            Belum ada notifikasi
          </h2>

          <p className="text-xs text-gray-500 mt-2 leading-relaxed">
            Kami akan menampilkan pengingat ketika bahan makanan
            kamu mendekati tanggal kedaluwarsa.
          </p>
        </div>
      )}

      {/* NOTIFIKASI HARI INI */}
      {todayNotifications.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-gray-900 mb-3">
            Hari ini
          </h2>

          <div className="space-y-3 mb-7">
            {todayNotifications.map(renderNotification)}
          </div>
        </>
      )}

      {/* NOTIFIKASI SEBELUMNYA */}
      {olderNotifications.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-gray-900 mb-3">
            Sebelumnya
          </h2>

          <div className="space-y-3 mb-7">
            {olderNotifications.map(renderNotification)}
          </div>
        </>
      )}

      {/* FOOTER */}
      <div className="text-center py-5">
        <p className="text-xs text-gray-400">
          Riwayat notifikasi MyPantryQu
        </p>
      </div>

    </div>
  );
}
