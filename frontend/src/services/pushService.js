
const API_URL =
  import.meta.env.VITE_API_URL ||
  'https://mypantryqu-api.onrender.com';

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY;

  console.log(
  'VAPID KEY TERBACA:',
  Boolean(VAPID_PUBLIC_KEY)
);

// Mengubah VAPID Public Key menjadi format Uint8Array
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat(
    (4 - (base64String.length % 4)) % 4
  );

  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((char) => char.charCodeAt(0))
  );
}

// Header autentikasi
function getHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

// Memeriksa dukungan browser
export function isPushSupported() {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

// Mengambil izin notifikasi
export async function requestNotificationPermission() {
  if (!isPushSupported()) {
    throw new Error(
      'Browser ini belum mendukung Push Notification.'
    );
  }

  const permission = await Notification.requestPermission();

  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Izin notifikasi ditolak. Ubah izin melalui pengaturan browser.'
        : 'Izin notifikasi belum diberikan.'
    );
  }

  return permission;
}

// Mendaftarkan perangkat ke Push Notification
export async function subscribePush(token) {
  if (!token) {
    throw new Error('Sesi login tidak ditemukan.');
  }

  if (!VAPID_PUBLIC_KEY) {
    throw new Error(
      'VITE_VAPID_PUBLIC_KEY belum dikonfigurasi.'
    );
  }

  if (!isPushSupported()) {
    throw new Error(
      'Browser tidak mendukung Push Notification.'
    );
  }

  await requestNotificationPermission();

  // Daftarkan Service Worker
  const registration =
    await navigator.serviceWorker.register('/sw.js');

  await navigator.serviceWorker.ready;

  const pushManager = registration.pushManager;

  // Gunakan subscription yang sudah ada jika tersedia
  let subscription = await pushManager.getSubscription();

  if (!subscription) {
    subscription = await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey:
        urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  // Kirim subscription ke backend
  const response = await fetch(
    `${API_URL}/push/subscribe`,
    {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({
        subscription: subscription.toJSON(),
      }),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.detail || 'Gagal mendaftarkan perangkat.'
    );
  }

  return {
    success: true,
    subscription,
    message: result.message,
  };
}

// Menonaktifkan Push Notification
export async function unsubscribePush(token) {
  if (!token) {
    throw new Error('Sesi login tidak ditemukan.');
  }

  if (!('serviceWorker' in navigator)) {
    throw new Error('Service Worker tidak tersedia.');
  }

  const registration =
    await navigator.serviceWorker.getRegistration('/');

  if (!registration) {
    return {
      success: true,
      message: 'Perangkat belum terdaftar.',
    };
  }

  const subscription =
    await registration.pushManager.getSubscription();

  if (!subscription) {
    return {
      success: true,
      message: 'Tidak ada subscription aktif.',
    };
  }

  // Hapus data subscription dari backend dahulu
  const response = await fetch(
    `${API_URL}/push/unsubscribe`,
    {
      method: 'DELETE',
      headers: getHeaders(token),
      body: JSON.stringify({
        endpoint: subscription.endpoint,
      }),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok && response.status !== 404) {
    throw new Error(
      result.detail || 'Gagal menghapus subscription.'
    );
  }

  // Hapus subscription dari browser
  await subscription.unsubscribe();

  return {
    success: true,
    message: 'Push Notification berhasil dinonaktifkan.',
  };
}

// Mengirim notifikasi percobaan
export async function sendTestPush(token) {
  if (!token) {
    throw new Error('Sesi login tidak ditemukan.');
  }

  const response = await fetch(
    `${API_URL}/push/test`,
    {
      method: 'POST',
      headers: getHeaders(token),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.detail || 'Gagal mengirim notifikasi percobaan.'
    );
  }

  if (!result.success) {
    throw new Error(
      result.message || 'Push gagal dikirim.'
    );
  }

  return result;
}
