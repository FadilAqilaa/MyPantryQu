
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    console.warn(
      'Browser ini belum mendukung Service Worker.'
    );
    return null;
  }

  try {
    const registration =
      await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

    console.log(
      'MyPantryQu Service Worker berhasil didaftarkan:',
      registration.scope
    );

    return registration;
  } catch (error) {
    console.error(
      'Gagal mendaftarkan Service Worker:',
      error
    );

    return null;
  }
}

registerServiceWorker();
