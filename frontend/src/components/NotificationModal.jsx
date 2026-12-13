import { useEffect, useState } from "react";

const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "Pengingat Bahan Hampir Kedaluwarsa",
    message: "Cek bahan makanan yang mendekati masa simpan agar bisa segera diolah.",
    time: "Hari ini",
    read: false,
  },
  {
    id: "notif-2",
    title: "Tips Pemilahan Sampah",
    message: "Pisahkan sisa bahan organik dan kemasan plastik sebelum dibuang.",
    time: "Kemarin",
    read: true,
  },
];

export default function NotificationModal({ isOpen, onClose }) {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 150);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div
      onClick={() => onClose?.()}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "#ffffff",
          color: "#111827",
          borderRadius: "10px",
          width: "100%",
          maxWidth: "560px",
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
            gap: "8px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>
            Riwayat Notifikasi ({unreadCount} belum dibaca)
          </h2>
          <div style={{ display: "flex", gap: "8px" }}>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  backgroundColor: "#f3f4f6",
                  color: "#111827",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Tandai Semua Dibaca
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose?.()}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #d1d5db",
                backgroundColor: "#f9fafb",
                color: "#111827",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Tutup (×)
            </button>
          </div>
        </div>

        <div
          style={{
            padding: "16px 18px",
            overflowY: "auto",
            flex: 1,
          }}
        >
          {loading && <p>Memuat riwayat notifikasi...</p>}
          {error && <p style={{ color: "#b91c1c" }}>Error: {error}</p>}

          {!loading && !error && notifications.length === 0 && (
            <p>Belum ada riwayat notifikasi.</p>
          )}

          {!loading && !error && notifications.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {notifications.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                    backgroundColor: item.read ? "#f9fafb" : "#fffbeb",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "4px",
                    }}
                  >
                    <strong>{item.title}</strong>
                    <span style={{ fontSize: "12px", color: "#6b7280" }}>
                      {item.time}
                    </span>
                  </div>
                  <p style={{ margin: "0 0 8px 0", color: "#374151" }}>
                    {item.message}
                  </p>
                  {!item.read ? (
                    <button
                      type="button"
                      onClick={() => markAsRead(item.id)}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: "#16a34a",
                        color: "#ffffff",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    >
                      Tandai Sudah Dibaca
                    </button>
                  ) : (
                    <span style={{ fontSize: "12px", color: "#15803d" }}>
                      Sudah dibaca
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}