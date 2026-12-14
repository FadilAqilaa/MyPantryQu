import React, { useState, useEffect } from 'react';

import SplashScreen from './components/SplashScreen';
import LoginPage, { SESSION_STORAGE_KEY } from './pages/LoginPage';
import HomePage from './pages/HomePage';
import InventarisPage from './pages/InventarisPage';
import ResepPage from './pages/ResepPage';
import ProfilPage from './pages/ProfilPage';
import AdminPage from './pages/AdminPage';

import BottomNav from './components/BottomNav';
import AddFoodModal from './components/AddFoodModal';
import DetailFoodModal from './components/DetailFoodModal';
import TrashGuideModal from './components/TrashGuideModal';
import NotificationModal from './components/NotificationModal';
import ResepAndalanModal from './components/ResepAndalanModal';

import {
  isPushSupported,
  subscribePush,
  unsubscribePush,
  sendTestPush,
} from './services/pushService';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'https://mypantryqu-api.onrender.com';

const FALLBACK_LOCATION_ID =
  'd9162426-e92a-4d60-b435-dd96042d0ed3';

// ==========================================
// DATA AWAL
// ==========================================

const INITIAL_ITEMS = [
  {
    id: 1,
    nama: 'Telur',
    jumlah: '6 pcs',
    lokasi: 'Kulkas',
    kategori: 'Protein',
    sisaHari: 2,
    tglBeli: '25 Nov',
    tglKedaluwarsa: '5 Des',
    foto_url: null,
  },
  {
    id: 2,
    nama: 'Susu',
    jumlah: '1 liter',
    lokasi: 'Kulkas',
    kategori: 'Susu & Olahan',
    sisaHari: 1,
    tglBeli: '29 Nov',
    tglKedaluwarsa: '4 Des',
    foto_url: null,
  },
  {
    id: 3,
    nama: 'Bayam',
    jumlah: '1 ikat',
    lokasi: 'Kulkas',
    kategori: 'Sayur',
    sisaHari: 0,
    tglBeli: '27 Nov',
    tglKedaluwarsa: '1 Des',
    foto_url: null,
  },
  {
    id: 4,
    nama: 'Beras',
    jumlah: '2 kg',
    lokasi: 'Rak dapur',
    kategori: 'Karbohidrat',
    sisaHari: 30,
    tglBeli: '1 Des',
    tglKedaluwarsa: '31 Des',
    foto_url: null,
  },
];

const INITIAL_CUSTOM_RECIPES = [
  {
    id: 101,
    nama: 'Nasi Goreng Kos',
    waktu: '15 menit',
    tingkat: 'Mudah',
    bahanUtama: ['nasi', 'telur', 'bawang'],
    bahanTambahan: [],
    isFeatured: false,
    langkah: [
      'Tumis bawang hingga harum, masukkan telur dan nasi, aduk dengan kecap manis.',
    ],
  },
];

// ==========================================
// HITUNG SISA HARI KEDALUWARSA
// ==========================================

function computeRemainingDays(dateStr, fallbackDays = 3) {
  if (!dateStr) return fallbackDays;

  const parsed = new Date(`${dateStr}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return fallbackDays;
  }

  const now = new Date();

  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const diffMs = parsed.getTime() - todayStart.getTime();

  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// ==========================================
// NORMALISASI NAMA LOKASI
// ==========================================

function normalizeLocationLabel(rawName) {
  const lower = (rawName || '').toLowerCase();

  if (lower.includes('freezer')) {
    return 'Freezer';
  }

  if (
    lower.includes('rak') ||
    lower.includes('dapur') ||
    lower.includes('pantry')
  ) {
    return 'Rak dapur';
  }

  return 'Kulkas';
}

// ==========================================
// NORMALISASI PREFERENSI USER
// ==========================================

function normalizeUserPreferences(profile, previousUser) {
  return {
    ...previousUser,

    id_user:
      profile.id_user ||
      profile.id ||
      previousUser.id_user,

    nama:
      profile.nama ||
      previousUser.nama,

    username:
      profile.username ||
      previousUser.username,

    satuanDefault:
      profile.satuanDefault ||
      previousUser.satuanDefault ||
      'pcs',

    lokasiDefault:
      profile.lokasiDefault ||
      previousUser.lokasiDefault ||
      'Kulkas',

    notifKedaluwarsa:
      profile.notifKedaluwarsa ??
      previousUser.notifKedaluwarsa ??
      true,

    izinPerangkat:
      profile.izinPerangkat ??
      previousUser.izinPerangkat ??
      true,
  };
}

// ==========================================
// KOMPONEN UTAMA APP
// ==========================================

export default function App() {

  // ==========================================
  // STATE USER
  // ==========================================

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);

      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [showSplash, setShowSplash] = useState(true);
  const [isFadingSplash, setIsFadingSplash] = useState(false);

  const [activeTab, setActiveTab] = useState('home');
  const [isAdminMode, setIsAdminMode] = useState(false);

  // ==========================================
  // STATE INVENTARIS
  // ==========================================

  const [items, setItems] = useState(INITIAL_ITEMS);
  const [storageLocations, setStorageLocations] = useState([]);

  // ==========================================
  // STATE RESEP
  // ==========================================

  const [customRecipes, setCustomRecipes] = useState(
    INITIAL_CUSTOM_RECIPES
  );

  const [serverRecipes, setServerRecipes] = useState([]);

  // ==========================================
  // STATE MODAL
  // ==========================================

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemToTrash, setItemToTrash] = useState(null);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isResepAndalanOpen, setIsResepAndalanOpen] = useState(false);

  // ==========================================
  // STATE NOTIFIKASI
  // ==========================================

  const [notifications, setNotifications] = useState([]);
  const [isNotifLoading, setIsNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState('');

  // ==========================================
  // STATE PUSH NOTIFICATION
  // ==========================================

  const [pushSupported] = useState(() => isPushSupported());

  const [pushPermission, setPushPermission] = useState(
    () =>
      typeof Notification !== 'undefined'
        ? Notification.permission
        : 'default'
  );

  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushError, setPushError] = useState('');

  // ==========================================
  // HEADER AUTHENTICATION
  // ==========================================

  const getAuthHeaders = (token) => ({
    'Content-Type': 'application/json',

    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
  });

  // ==========================================
  // SIMPAN SESI USER
  // ==========================================

  const updateUserSession = (updatedUser) => {
    setUser((previousUser) => {
      const merged = {
        ...previousUser,
        ...updatedUser,
      };

      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(merged)
      );

      return merged;
    });
  };

  // ==========================================
  // AMBIL NOTIFIKASI DARI BACKEND
  // ==========================================

  const fetchNotifications = async () => {
    if (!user?.access_token || user?.role === 'admin') {
      return;
    }

    setIsNotifLoading(true);
    setNotifError('');

    try {
      const response = await fetch(
        `${API_URL}/notifications`,
        {
          method: 'GET',
          headers: getAuthHeaders(user.access_token),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || 'Gagal mengambil notifikasi.'
        );
      }

      setNotifications(
        Array.isArray(result.data)
          ? result.data
          : []
      );

    } catch (error) {
      console.error(
        'Gagal mengambil notifikasi:',
        error
      );

      setNotifError(error.message);

    } finally {
      setIsNotifLoading(false);
    }
  };

  // ==========================================
  // TANDAI SATU NOTIFIKASI SUDAH DIBACA
  // ==========================================

  const handleMarkNotificationRead = async (notificationId) => {
    if (!user?.access_token) return;

    try {
      const response = await fetch(
        `${API_URL}/notifications/${notificationId}/read`,
        {
          method: 'PUT',
          headers: getAuthHeaders(user.access_token),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.detail || 'Gagal memperbarui notifikasi.'
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id_notification === notificationId
            ? {
                ...item,
                status: 'dibaca',
              }
            : item
        )
      );

      setNotifError('');

    } catch (error) {
      console.error(
        'Gagal menandai notifikasi:',
        error
      );

      setNotifError(error.message);
    }
  };

  // ==========================================
  // TANDAI SEMUA NOTIFIKASI SUDAH DIBACA
  // ==========================================

  const handleMarkAllNotificationsRead = async () => {
    if (!user?.access_token) return;

    try {
      const response = await fetch(
        `${API_URL}/notifications/read-all`,
        {
          method: 'PUT',
          headers: getAuthHeaders(user.access_token),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.detail || 'Gagal memperbarui notifikasi.'
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          status: 'dibaca',
        }))
      );

      setNotifError('');

    } catch (error) {
      console.error(
        'Gagal menandai semua notifikasi:',
        error
      );

      setNotifError(error.message);
    }
  };

  // ==========================================
  // AKTIFKAN PUSH NOTIFICATION
  // ==========================================

  const handleEnablePush = async () => {
    if (!user?.access_token || user?.role === 'admin') {
      setPushError('Silakan login sebagai pengguna terlebih dahulu.');
      return;
    }

    setPushLoading(true);
    setPushError('');

    try {
      const result = await subscribePush(user.access_token);

      setPushSubscribed(true);
      setPushPermission(Notification.permission);

      window.alert(
        result.message || 'Notifikasi perangkat berhasil diaktifkan!'
      );
    } catch (error) {
      console.error('Gagal mengaktifkan push:', error);
      setPushError(error.message || 'Gagal mengaktifkan notifikasi.');
    } finally {
      setPushLoading(false);
    }
  };

  // ==========================================
  // NONAKTIFKAN PUSH NOTIFICATION
  // ==========================================

  const handleDisablePush = async () => {
    if (!user?.access_token) return;

    setPushLoading(true);
    setPushError('');

    try {
      await unsubscribePush(user.access_token);

      setPushSubscribed(false);
      setPushPermission(Notification.permission);

      window.alert('Notifikasi perangkat berhasil dinonaktifkan.');
    } catch (error) {
      console.error('Gagal menonaktifkan push:', error);
      setPushError(error.message || 'Gagal menonaktifkan notifikasi.');
    } finally {
      setPushLoading(false);
    }
  };

  // ==========================================
  // TES PUSH NOTIFICATION
  // ==========================================

  const handleTestPush = async () => {
    if (!user?.access_token) return;

    setPushLoading(true);
    setPushError('');

    try {
      const result = await sendTestPush(user.access_token);

      window.alert(
        `${result.message}\nBerhasil: ${result.berhasil}\nGagal: ${result.gagal}`
      );
    } catch (error) {
      console.error('Tes push gagal:', error);
      setPushError(error.message || 'Gagal mengirim notifikasi percobaan.');
    } finally {
      setPushLoading(false);
    }
  };

  // ==========================================
  // PERIKSA SUBSCRIPTION PERANGKAT
  // ==========================================

  useEffect(() => {
    if (!user?.access_token || user?.role === 'admin') {
      setPushSubscribed(false);
      return;
    }

    let cancelled = false;

    const checkSubscription = async () => {
      try {
        if (!('serviceWorker' in navigator)) return;

        const registration =
          await navigator.serviceWorker.getRegistration('/');

        if (!registration) {
          if (!cancelled) setPushSubscribed(false);
          return;
        }

        const subscription =
          await registration.pushManager.getSubscription();

        if (!cancelled) {
          setPushSubscribed(Boolean(subscription));

          setPushPermission(
            typeof Notification !== 'undefined'
              ? Notification.permission
              : 'default'
          );
        }
      } catch (error) {
        console.error('Gagal memeriksa subscription:', error);
      }
    };

    checkSubscription();

    return () => {
      cancelled = true;
    };
  }, [user?.access_token, user?.role]);

  // ==========================================
  // SPLASH SCREEN
  // ==========================================

  useEffect(() => {
    let isMounted = true;
    let fadeTimer;

    const initApp = async () => {
      const minSplashDuration = new Promise((resolve) => {
        setTimeout(resolve, 1500);
      });

      const wakeUpBackend = fetch(`${API_URL}/`).catch(() => null);

      try {
        await Promise.all([
          minSplashDuration,
          wakeUpBackend,
        ]);
      } finally {
        if (isMounted) {
          setIsFadingSplash(true);

          fadeTimer = setTimeout(() => {
            if (isMounted) {
              setShowSplash(false);
            }
          }, 500);
        }
      }
    };

    initApp();

    return () => {
      isMounted = false;
      clearTimeout(fadeTimer);
    };
  }, []);

  // ==========================================
  // SINKRONISASI DATA PENGGUNA
  // ==========================================

  useEffect(() => {
    if (!user?.access_token) return;

    let cancelled = false;

    const token = user.access_token;
    const headers = getAuthHeaders(token);

    const fetchUserData = async () => {
      try {

        // --------------------------------------
        // 1. AMBIL PROFIL DAN PREFERENSI
        // --------------------------------------

        if (user.role !== 'admin') {
          try {
            const profileRes = await fetch(
              `${API_URL}/users/me`,
              { headers }
            );

            if (!profileRes.ok) {
              const errorData = await profileRes
                .json()
                .catch(() => ({}));

              throw new Error(
                errorData.detail ||
                'Gagal mengambil profil pengguna.'
              );
            }

            const profileJson = await profileRes.json();
            const profile = profileJson.user || profileJson;

            if (!cancelled) {
              setUser((previousUser) => {
                if (
                  !previousUser ||
                  previousUser.access_token !== token
                ) {
                  return previousUser;
                }

                const updatedUser = normalizeUserPreferences(
                  profile,
                  previousUser
                );

                localStorage.setItem(
                  SESSION_STORAGE_KEY,
                  JSON.stringify(updatedUser)
                );

                return updatedUser;
              });
            }

          } catch (profileError) {
            console.error(
              'Gagal memuat profil dan preferensi:',
              profileError
            );
          }
        }

        // --------------------------------------
        // 2. AMBIL LOKASI PENYIMPANAN
        // --------------------------------------

        let locationMap = {};
        let loadedLocations = [];

        const locRes = await fetch(
          `${API_URL}/storage-locations`,
          { headers }
        );

        if (locRes.ok) {
          const locJson = await locRes.json();

          loadedLocations = Array.isArray(locJson.data)
            ? locJson.data
            : [];

          if (!cancelled) {
            setStorageLocations(loadedLocations);
          }

          loadedLocations.forEach((loc) => {
            locationMap[loc.id_location] =
              normalizeLocationLabel(loc.nama_lokasi);
          });
        }

        if (cancelled) return;

        if (user.role === 'admin') return;

        // --------------------------------------
        // 3. AMBIL INVENTARIS
        // --------------------------------------

        const foodRes = await fetch(
          `${API_URL}/cek-kedaluwarsa-harian`,
          { headers }
        );

        if (foodRes.ok) {
          const foodJson = await foodRes.json();

          const rows = Array.isArray(foodJson.data)
            ? foodJson.data
            : [];

          const mappedItems = rows.map((row) => ({
            id: row.id_food_item,
            nama: row.nama,

            jumlah: `${row.jumlah} ${row.satuan || 'pcs'}`,
            jumlahAngka: row.jumlah,
            satuan: row.satuan || 'pcs',

            lokasi:
              locationMap[row.id_location] ||
              normalizeLocationLabel(row.nama_lokasi),

            kategori: 'Bahan Makanan',

            sisaHari: computeRemainingDays(
              row.tanggal_kadaluwarsa,
              row.sisa_hari ?? 3
            ),

            tglKedaluwarsa: row.tanggal_kadaluwarsa,
            tanggal_kadaluwarsa: row.tanggal_kadaluwarsa,

            id_location: row.id_location,
            foto_url: row.foto_url || null,
          }));

          if (!cancelled) {
            setItems(mappedItems);
          }
        }

        // --------------------------------------
        // 4. AMBIL RESEP
        // --------------------------------------

        const recipeRes = await fetch(
          `${API_URL}/recipes`,
          { headers }
        );

        if (recipeRes.ok) {
          const recipeJson = await recipeRes.json();

          const recipeRows = Array.isArray(recipeJson.data)
            ? recipeJson.data
            : [];

          const mappedRecipes = recipeRows.map((recipe) => ({
            id: recipe.id_recipe,
            nama: recipe.nama_resep,

            waktu: '15 menit',
            tingkat: 'Mudah',

            bahanUtama: (recipe.bahan || '')
              .split(',')
              .map((ingredient) => ingredient.trim().toLowerCase())
              .filter(Boolean),

            bahanTambahan: [],
            isFeatured: false,
            isUserOwned: Boolean(recipe.id_user),

            langkah: recipe.langkah_pembuatan
              ? recipe.langkah_pembuatan
                  .split('\n')
                  .filter(Boolean)
              : [
                  'Siapkan semua bahan dan masak hingga matang sesuai selera.',
                ],
          }));

          if (!cancelled) {
            setServerRecipes(mappedRecipes);
          }
        }

      } catch (error) {
        if (!cancelled) {
          console.error(
            'Gagal menyinkronkan data backend:',
            error
          );
        }
      }
    };

    fetchUserData();

    return () => {
      cancelled = true;
    };

  }, [user?.access_token, user?.role]);

  // ==========================================
  // AMBIL NOTIFIKASI KETIKA MODAL DIBUKA
  // ==========================================

  useEffect(() => {
    if (!isNotifOpen || !user?.access_token) {
      return;
    }

    let cancelled = false;

    const loadNotifications = async () => {
      setIsNotifLoading(true);
      setNotifError('');

      try {
        const response = await fetch(
          `${API_URL}/notifications`,
          {
            headers: getAuthHeaders(user.access_token),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.detail || 'Gagal mengambil notifikasi.'
          );
        }

        if (!cancelled) {
          setNotifications(
            Array.isArray(result.data)
              ? result.data
              : []
          );
        }

      } catch (error) {
        if (!cancelled) {
          console.error(error);
          setNotifError(error.message);
        }

      } finally {
        if (!cancelled) {
          setIsNotifLoading(false);
        }
      }
    };

    loadNotifications();

    return () => {
      cancelled = true;
    };

  }, [isNotifOpen, user?.access_token]);

  // ==========================================
  // SPLASH DAN LOGIN
  // ==========================================

  if (showSplash) {
    return (
      <div className="bg-gray-900 min-h-screen">
        <SplashScreen isFading={isFadingSplash} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-gray-900 min-h-screen">
        <div className="animate-page-enter">
          <LoginPage
            onLogin={(userData) => {
              setUser(userData);

              localStorage.setItem(
                SESSION_STORAGE_KEY,
                JSON.stringify(userData)
              );
            }}
          />
        </div>
      </div>
    );
  }

  // ==========================================
  // MODE ADMIN
  // ==========================================

  if (isAdminMode) {
    return (
      <div className="animate-page-enter">
        <AdminPage
          user={user}
          onBackToUserApp={() => setIsAdminMode(false)}
        />
      </div>
    );
  }

  // ==========================================
  // MENCARI ID LOKASI
  // ==========================================

  const resolveLocationIdByLabel = (label, fallbackId) => {
    if (fallbackId) return fallbackId;

    const target = normalizeLocationLabel(label).toLowerCase();

    const matched = storageLocations.find(
      (loc) =>
        normalizeLocationLabel(loc.nama_lokasi).toLowerCase() === target
    );

    return (
      matched?.id_location ||
      storageLocations[0]?.id_location ||
      user?.default_location_id ||
      items.find((item) => item.id_location)?.id_location ||
      FALLBACK_LOCATION_ID
    );
  };

  // ==========================================
  // SIMPAN / EDIT BAHAN MAKANAN
  // ==========================================

  const handleSaveFood = async (foodData) => {
    const isEdit = Boolean(editingItem);

    const resolvedLocationId = resolveLocationIdByLabel(
      foodData.lokasi,
      foodData.id_location
    );

    const normalizedFood = {
      ...foodData,

      lokasi: normalizeLocationLabel(foodData.lokasi),
      id_location: resolvedLocationId,

      sisaHari: computeRemainingDays(
        foodData.tanggal_kadaluwarsa,
        foodData.sisaHari ?? 3
      ),
    };

    setItems((previousItems) => {
      const exists = previousItems.some(
        (item) => item.id === normalizedFood.id
      );

      if (exists) {
        return previousItems.map((item) =>
          item.id === normalizedFood.id
            ? normalizedFood
            : item
        );
      }

      return [normalizedFood, ...previousItems];
    });

    setEditingItem(null);

    if (!user?.access_token || user?.role === 'admin') {
      return;
    }

    const payload = {
      nama: normalizedFood.nama,

      jumlah:
        Number(normalizedFood.jumlahAngka) ||
        parseInt(normalizedFood.jumlah, 10) ||
        1,

      satuan: normalizedFood.satuan || 'pcs',

      tanggal_kadaluwarsa:
        normalizedFood.tanggal_kadaluwarsa ||
        new Date().toISOString().split('T')[0],

      foto_url: normalizedFood.foto_url || null,

      id_user: user.id_user,
      id_location: resolvedLocationId,
    };

    try {
      if (
        isEdit &&
        typeof normalizedFood.id === 'string'
      ) {
        const res = await fetch(
          `${API_URL}/food-items/${normalizedFood.id}`,
          {
            method: 'PUT',
            headers: getAuthHeaders(user.access_token),
            body: JSON.stringify(payload),
          }
        );

        if (!res.ok) {
          console.error(
            'Server gagal mengupdate bahan:',
            await res.text()
          );
        }

      } else {
        const res = await fetch(
          `${API_URL}/food-items`,
          {
            method: 'POST',
            headers: getAuthHeaders(user.access_token),
            body: JSON.stringify(payload),
          }
        );

        if (res.ok) {
          const created = await res.json();

          if (created.id_food_item) {
            setItems((previousItems) =>
              previousItems.map((item) =>
                item.id === normalizedFood.id
                  ? {
                      ...item,
                      id: created.id_food_item,
                    }
                  : item
              )
            );
          }
        } else {
          console.error(
            'Server gagal menambah bahan:',
            await res.text()
          );
        }
      }

    } catch (error) {
      console.error(
        'Gagal menyimpan bahan ke backend:',
        error
      );
    }
  };

  // ==========================================
  // HAPUS BAHAN MAKANAN
  // ==========================================

  const handleDeleteFood = async (itemToDelete) => {
    setItems((previousItems) =>
      previousItems.filter(
        (item) => item.id !== itemToDelete.id
      )
    );

    setItemToTrash(null);
    setSelectedItem(null);

    if (
      user?.access_token &&
      typeof itemToDelete.id === 'string'
    ) {
      try {
        const res = await fetch(
          `${API_URL}/food-items/${itemToDelete.id}`,
          {
            method: 'DELETE',
            headers: getAuthHeaders(user.access_token),
          }
        );

        if (!res.ok) {
          console.error(
            'Server gagal menghapus bahan:',
            await res.text()
          );
        }

      } catch (error) {
        console.error(
          'Gagal menghapus bahan:',
          error
        );
      }
    }
  };

  // ==========================================
  // TAMBAH / EDIT RESEP ANDALAN
  // ==========================================

const handleSaveCustomRecipe = async (recipeData) => {
    const isServerEdit = typeof recipeData.id === 'string';

    setCustomRecipes((previousRecipes) => {
      const exists = previousRecipes.some(
        (recipe) => recipe.id === recipeData.id
      );

      if (exists) {
        return previousRecipes.map((recipe) =>
          recipe.id === recipeData.id ? recipeData : recipe
        );
      }

      return [recipeData, ...previousRecipes];
    });

    if (isServerEdit) {
      setServerRecipes((previousRecipes) =>
        previousRecipes.map((recipe) =>
          recipe.id === recipeData.id
            ? { ...recipe, ...recipeData, isUserOwned: true }
            : recipe
        )
      );
    }

    if (user?.access_token && user?.role !== 'admin') {
      try {
        const endpoint = isServerEdit
          ? `${API_URL}/recipes/${recipeData.id}`
          : `${API_URL}/recipes`;

        const res = await fetch(endpoint, {
          method: isServerEdit ? 'PUT' : 'POST',
          headers: getAuthHeaders(user.access_token),
          body: JSON.stringify({
            nama_resep: recipeData.nama,
            bahan: recipeData.bahanUtama.join(', '),
            langkah_pembuatan: recipeData.langkah.join('\n'),
          }),
        });

        if (res.ok && !isServerEdit) {
          const created = await res.json();
          const newId = created.data?.id_recipe;

          if (newId) {
            setCustomRecipes((previousRecipes) =>
              previousRecipes.map((recipe) =>
                recipe.id === recipeData.id ? { ...recipe, id: newId } : recipe
              )
            );

            setServerRecipes((previousRecipes) => [
              {
                ...recipeData,
                id: newId,
                isUserOwned: true,
              },
              ...previousRecipes,
            ]);
          }
        } else if (!res.ok) {
          console.error('Server gagal menyimpan resep:', await res.text());
        }
      } catch (error) {
        console.error('Gagal menyimpan resep:', error);
      }
    }
  };

  // ==========================================
  // HAPUS RESEP ANDALAN
  // ==========================================

  const handleDeleteCustomRecipe = async (id) => {
    const isServerRecipe = typeof id === 'string';

    if (
      isServerRecipe &&
      user?.access_token &&
      user?.role !== 'admin'
    ) {
      try {
        const res = await fetch(
          `${API_URL}/recipes/${id}`,
          {
            method: 'DELETE',
            headers: getAuthHeaders(user.access_token),
          }
        );

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(
            data.detail || 'Server gagal menghapus resep.'
          );
        }

      } catch (error) {
        console.error(
          'Gagal menghapus resep:',
          error
        );

        window.alert(
          error.message ||
          'Resep belum berhasil dihapus. Silakan coba lagi.'
        );

        return;
      }
    }

    setCustomRecipes((previousRecipes) =>
      previousRecipes.filter(
        (recipe) => recipe.id !== id
      )
    );

    setServerRecipes((previousRecipes) =>
      previousRecipes.filter(
        (recipe) => recipe.id !== id
      )
    );
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);

    setUser(null);

    setItems(INITIAL_ITEMS);
    setStorageLocations([]);
    setCustomRecipes(INITIAL_CUSTOM_RECIPES);
    setServerRecipes([]);

    setNotifications([]);
    setNotifError('');
    setIsNotifLoading(false);

    setIsAdminMode(false);
    setActiveTab('home');

    setIsAddModalOpen(false);
    setEditingItem(null);
    setSelectedItem(null);
    setItemToTrash(null);

    setIsNotifOpen(false);
    setIsResepAndalanOpen(false);
  };

  // ==========================================
  // GABUNGKAN RESEP PENGGUNA
  // ==========================================

  const userCustomRecipes = [
    ...customRecipes,

    ...serverRecipes.filter(
      (serverRecipe) =>
        serverRecipe.isUserOwned &&
        !customRecipes.some(
          (customRecipe) =>
            customRecipe.id === serverRecipe.id ||
            customRecipe.nama === serverRecipe.nama
        )
    ),
  ];

  // ==========================================
  // RENDER UTAMA
  // ==========================================

  return (
    <div className="bg-gray-900 min-h-screen">

      <div className="max-w-md mx-auto min-h-screen bg-[#F8F9F8] relative shadow-2xl overflow-x-hidden">

        <div
          key={activeTab}
          className="animate-page-enter"
        >

          {/* BERANDA */}

          {activeTab === 'home' && (
            <HomePage
              user={user}
              items={items}
              serverRecipes={serverRecipes}
              customRecipes={customRecipes}
              onOpenAddModal={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              onSelectRecipe={() => setActiveTab('resep')}
            />
          )}

          {/* INVENTARIS */}

          {activeTab === 'inventaris' && (
            <InventarisPage
              items={items}
              onOpenAddModal={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              onSelectItem={(item) => setSelectedItem(item)}
            />
          )}

          {/* RESEP */}

          {activeTab === 'resep' && (
            <ResepPage
              items={items}
              customRecipes={customRecipes}
              serverRecipes={serverRecipes}
              onOpenAddRecipe={() =>
                setIsResepAndalanOpen(true)
              }
            />
          )}

          {/* PROFIL */}

          {activeTab === 'profil' && (
            <ProfilPage
              user={user}
              onUpdateUser={updateUserSession}
              onOpenNotif={() => setIsNotifOpen(true)}
              onOpenAdmin={() => setIsAdminMode(true)}
              onLogout={handleLogout}
            />
          )}

        </div>

        {/* ================================== */}
        {/* MODAL TAMBAH / EDIT BAHAN */}
        {/* ================================== */}

        <AddFoodModal
          isOpen={isAddModalOpen}
          editData={editingItem}

          defaultSatuan={
            user?.satuanDefault || 'pcs'
          }

          defaultLokasi={
            user?.lokasiDefault || 'Kulkas'
          }

          onClose={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
          }}

          onSave={handleSaveFood}
        />

        {/* ================================== */}
        {/* DETAIL BAHAN */}
        {/* ================================== */}

        <DetailFoodModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}

          onTrashClick={(item) => {
            setSelectedItem(null);
            setItemToTrash(item);
          }}

          onEditClick={(item) => {
            setSelectedItem(null);
            setEditingItem(item);
            setIsAddModalOpen(true);
          }}
        />

        {/* ================================== */}
        {/* PANDUAN PEMILAHAN SAMPAH */}
        {/* ================================== */}

        <TrashGuideModal
          item={itemToTrash}
          onConfirm={handleDeleteFood}
          onCancel={() => setItemToTrash(null)}
        />

        {/* ================================== */}
        {/* NOTIFICATION MODAL */}
        {/* ================================== */}

        <NotificationModal
          isOpen={isNotifOpen}
          onClose={() => setIsNotifOpen(false)}

          notifications={notifications}
          loading={isNotifLoading}
          error={notifError}

          notifEnabled={
            user?.notifKedaluwarsa ?? true
          }

          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onRefresh={fetchNotifications}

          pushSupported={pushSupported}
          pushPermission={pushPermission}
          pushSubscribed={pushSubscribed}
          pushLoading={pushLoading}
          pushError={pushError}

          onEnablePush={handleEnablePush}
          onDisablePush={handleDisablePush}
          onTestPush={handleTestPush}
        />

        {/* ================================== */}
        {/* RESEP ANDALAN */}
        {/* ================================== */}

        <ResepAndalanModal
          isOpen={isResepAndalanOpen}
          onClose={() => setIsResepAndalanOpen(false)}
          customRecipes={userCustomRecipes}
          onSaveRecipe={handleSaveCustomRecipe}
          onDeleteRecipe={handleDeleteCustomRecipe}
        />

        {/* ================================== */}
        {/* NAVIGASI BAWAH */}
        {/* ================================== */}

        <BottomNav
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

      </div>
    </div>
  );
}