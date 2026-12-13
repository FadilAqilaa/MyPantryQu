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

const API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';
const FALLBACK_LOCATION_ID = 'd9162426-e92a-4d60-b435-dd96042d0ed3';

const INITIAL_ITEMS = [
  { id: 1, nama: 'Telur', jumlah: '6 pcs', lokasi: 'Kulkas', kategori: 'Protein', sisaHari: 2, tglBeli: '25 Nov', tglKedaluwarsa: '5 Des', foto_url: null },
  { id: 2, nama: 'Susu', jumlah: '1 liter', lokasi: 'Kulkas', kategori: 'Susu & Olahan', sisaHari: 1, tglBeli: '29 Nov', tglKedaluwarsa: '4 Des', foto_url: null },
  { id: 3, nama: 'Bayam', jumlah: '1 ikat', lokasi: 'Kulkas', kategori: 'Sayur', sisaHari: 0, tglBeli: '27 Nov', tglKedaluwarsa: '1 Des', foto_url: null },
  { id: 4, nama: 'Beras', jumlah: '2 kg', lokasi: 'Rak dapur', kategori: 'Karbohidrat', sisaHari: 30, tglBeli: '1 Des', tglKedaluwarsa: '31 Des', foto_url: null },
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
    langkah: ['Tumis bawang hingga harum, masukkan telur dan nasi, aduk dengan kecap manis.'],
  },
];

function computeRemainingDays(dateStr, fallbackDays = 3) {
  if (!dateStr) return fallbackDays;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return fallbackDays;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = parsed.getTime() - todayStart.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function normalizeLocationLabel(rawName) {
  const lower = (rawName || '').toLowerCase();
  if (lower.includes('freezer')) return 'Freezer';
  if (lower.includes('rak') || lower.includes('dapur') || lower.includes('pantry')) {
    return 'Rak dapur';
  }
  return 'Kulkas';
}

export default function App() {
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
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [storageLocations, setStorageLocations] = useState([]);
  const [customRecipes, setCustomRecipes] = useState(INITIAL_CUSTOM_RECIPES);
  const [serverRecipes, setServerRecipes] = useState([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemToTrash, setItemToTrash] = useState(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isResepAndalanOpen, setIsResepAndalanOpen] = useState(false);

  const getAuthHeaders = (token) => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  useEffect(() => {
    let isMounted = true;

    const initApp = async () => {
      const minSplashDuration = new Promise((resolve) => setTimeout(resolve, 1500));
      const wakeUpBackend = fetch(`${API_URL}/`).catch(() => null);

      try {
        await Promise.all([minSplashDuration, wakeUpBackend]);
      } finally {
        if (isMounted) {
          setIsFadingSplash(true);
          setTimeout(() => {
            if (isMounted) setShowSplash(false);
          }, 500);
        }
      }
    };

    initApp();
    return () => {
      isMounted = false;
    };
  }, []);

  // Sinkronisasi lokasi, inventaris, dan resep dari backend saat user login
  useEffect(() => {
    if (!user?.access_token) return;

    const headers = getAuthHeaders(user.access_token);

    const fetchUserData = async () => {
      try {
        // 1. Ambil daftar lokasi penyimpanan dari Supabase
        let locationMap = {};
        let loadedLocations = [];
        const locRes = await fetch(`${API_URL}/storage-locations`, { headers });
        if (locRes.ok) {
          const locJson = await locRes.json();
          loadedLocations = Array.isArray(locJson.data) ? locJson.data : [];
          setStorageLocations(loadedLocations);
          loadedLocations.forEach((loc) => {
            locationMap[loc.id_location] = normalizeLocationLabel(loc.nama_lokasi);
          });
        }

        // Jika akun role admin, lewati endpoint khusus user biasa
        if (user.role === 'admin') return;

        // 2. Ambil daftar bahan makanan & hitung sisa hari akurat
        const foodRes = await fetch(`${API_URL}/cek-kedaluwarsa-harian`, { headers });
        if (foodRes.ok) {
          const foodJson = await foodRes.json();
          const rows = Array.isArray(foodJson.data) ? foodJson.data : [];

          const validLocationId =
            loadedLocations[0]?.id_location ||
            rows.find((r) => r.id_location)?.id_location ||
            user.default_location_id ||
            null;

          if (validLocationId && validLocationId !== user.default_location_id) {
            setUser((prev) => {
              if (!prev) return prev;
              const updatedUser = { ...prev, default_location_id: validLocationId };
              localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updatedUser));
              return updatedUser;
            });
          }

          const mappedItems = rows.map((row) => ({
            id: row.id_food_item,
            nama: row.nama,
            jumlah: `${row.jumlah} pcs`,
            jumlahAngka: row.jumlah,
            lokasi:
              locationMap[row.id_location] ||
              normalizeLocationLabel(row.nama_lokasi),
            kategori: 'Bahan Makanan',
            sisaHari: computeRemainingDays(row.tanggal_kadaluwarsa, row.sisa_hari ?? 3),
            tglKedaluwarsa: row.tanggal_kadaluwarsa,
            tanggal_kadaluwarsa: row.tanggal_kadaluwarsa,
            id_location: row.id_location,
            foto_url: row.foto_url || null,
          }));
          setItems(mappedItems);
        }

        // 3. Ambil daftar resep dari backend
        const recipeRes = await fetch(`${API_URL}/recipes`, { headers });
        if (recipeRes.ok) {
          const recipeJson = await recipeRes.json();
          const recipeRows = Array.isArray(recipeJson.data) ? recipeJson.data : [];
          const mappedRecipes = recipeRows.map((r) => ({
            id: r.id_recipe,
            nama: r.nama_resep,
            waktu: '15 menit',
            tingkat: 'Mudah',
            bahanUtama: (r.bahan || '')
              .split(',')
              .map((b) => b.trim().toLowerCase())
              .filter(Boolean),
            bahanTambahan: [],
            isFeatured: false,
            isUserOwned: Boolean(r.id_user),
            langkah: r.langkah_pembuatan
              ? r.langkah_pembuatan.split('\n').filter(Boolean)
              : ['Siapkan semua bahan dan masak hingga matang sesuai selera.'],
          }));
          setServerRecipes(mappedRecipes);
        }
      } catch (err) {
        console.error('Gagal menyinkronkan data dari backend:', err);
      }
    };

    fetchUserData();
  }, [user?.access_token, user?.role]);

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
          <LoginPage onLogin={(userData) => setUser(userData)} />
        </div>
      </div>
    );
  }

  if (isAdminMode) {
    return (
      <div className="animate-page-enter">
        <AdminPage user={user} onBackToUserApp={() => setIsAdminMode(false)} />
      </div>
    );
  }

  const resolveLocationIdByLabel = (label, fallbackId) => {
    if (fallbackId) return fallbackId;
    const target = normalizeLocationLabel(label).toLowerCase();
    const matched = storageLocations.find(
      (loc) => normalizeLocationLabel(loc.nama_lokasi).toLowerCase() === target
    );
    return (
      matched?.id_location ||
      storageLocations[0]?.id_location ||
      user?.default_location_id ||
      items.find((i) => i.id_location)?.id_location ||
      FALLBACK_LOCATION_ID
    );
  };

  // Simpan / Edit Bahan (POST & PUT /food-items)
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
      sisaHari: computeRemainingDays(foodData.tanggal_kadaluwarsa, foodData.sisaHari ?? 3),
    };

    setItems((prev) => {
      const exists = prev.some((item) => item.id === normalizedFood.id);
      if (exists) {
        return prev.map((item) => (item.id === normalizedFood.id ? normalizedFood : item));
      }
      return [normalizedFood, ...prev];
    });
    setEditingItem(null);

    if (!user?.access_token || user?.role === 'admin') return;

    const payload = {
      nama: normalizedFood.nama,
      jumlah: Number(normalizedFood.jumlahAngka) || parseInt(normalizedFood.jumlah, 10) || 1,
      tanggal_kadaluwarsa:
        normalizedFood.tanggal_kadaluwarsa || new Date().toISOString().split('T')[0],
      foto_url: normalizedFood.foto_url || null,
      id_user: user.id_user,
      id_location: resolvedLocationId,
    };

    try {
      if (isEdit && typeof normalizedFood.id === 'string') {
        const res = await fetch(`${API_URL}/food-items/${normalizedFood.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(user.access_token),
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          console.error('Server gagal mengupdate bahan:', await res.text());
        }
      } else {
        const res = await fetch(`${API_URL}/food-items`, {
          method: 'POST',
          headers: getAuthHeaders(user.access_token),
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const created = await res.json();
          if (created.id_food_item) {
            setItems((prev) =>
              prev.map((item) =>
                item.id === normalizedFood.id ? { ...item, id: created.id_food_item } : item
              )
            );
          }
        } else {
          console.error('Server gagal menambah bahan:', await res.text());
        }
      }
    } catch (err) {
      console.error('Gagal menyimpan bahan ke backend:', err);
    }
  };

  // Hapus Bahan (DELETE /food-items/{id})
  const handleDeleteFood = async (itemToDelete) => {
    setItems((prev) => prev.filter((item) => item.id !== itemToDelete.id));
    setItemToTrash(null);
    setSelectedItem(null);

    if (user?.access_token && typeof itemToDelete.id === 'string') {
      try {
        const res = await fetch(`${API_URL}/food-items/${itemToDelete.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders(user.access_token),
        });
        if (!res.ok) {
          console.error('Server gagal menghapus bahan:', await res.text());
        }
      } catch (err) {
        console.error('Gagal menghapus bahan di backend:', err);
      }
    }
  };

  // Tambah Resep Andalan (POST /recipes)
  const handleSaveCustomRecipe = async (recipeData) => {
    setCustomRecipes((prev) => {
      const exists = prev.some((r) => r.id === recipeData.id);
      if (exists) {
        return prev.map((r) => (r.id === recipeData.id ? recipeData : r));
      }
      return [recipeData, ...prev];
    });

    if (user?.access_token && user?.role !== 'admin') {
      try {
        const res = await fetch(`${API_URL}/recipes`, {
          method: 'POST',
          headers: getAuthHeaders(user.access_token),
          body: JSON.stringify({
            nama_resep: recipeData.nama,
            bahan: recipeData.bahanUtama.join(', '),
            langkah_pembuatan: recipeData.langkah.join('\n'),
          }),
        });
        if (res.ok) {
          const created = await res.json();
          const newId = created.data?.id_recipe;
          if (newId) {
            setCustomRecipes((prev) =>
              prev.map((r) => (r.id === recipeData.id ? { ...r, id: newId } : r))
            );
            setServerRecipes((prev) => [
              { ...recipeData, id: newId, isUserOwned: true },
              ...prev,
            ]);
          }
        } else {
          console.error('Server gagal menyimpan resep:', await res.text());
        }
      } catch (err) {
        console.error('Gagal menyimpan resep ke backend:', err);
      }
    }
  };

  // Hapus Resep Andalan (DELETE /recipes/{id})
  const handleDeleteCustomRecipe = async (id) => {
    setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
    setServerRecipes((prev) => prev.filter((r) => r.id !== id));

    if (user?.access_token && typeof id === 'string') {
      try {
        const res = await fetch(`${API_URL}/recipes/${id}`, {
          method: 'DELETE',
          headers: getAuthHeaders(user.access_token),
        });
        if (!res.ok) {
          console.error('Server gagal menghapus resep:', await res.text());
        }
      } catch (err) {
        console.error('Gagal menghapus resep di backend:', err);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setUser(null);
    setItems(INITIAL_ITEMS);
    setServerRecipes([]);
    setIsAdminMode(false);
    setActiveTab('home');
  };

  const userCustomRecipes = [
    ...customRecipes,
    ...serverRecipes.filter(
      (sr) =>
        sr.isUserOwned &&
        !customRecipes.some((cr) => cr.id === sr.id || cr.nama === sr.nama)
    ),
  ];

  return (
    <div className="bg-gray-900 min-h-screen">
      <div className="max-w-md mx-auto min-h-screen bg-[#F8F9F8] relative shadow-2xl overflow-x-hidden">
        <div key={activeTab} className="animate-page-enter">
          {activeTab === 'home' && (
            <HomePage
              user={user}
              items={items}
              onOpenAddModal={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              onSelectRecipe={() => setActiveTab('resep')}
            />
          )}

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

          {activeTab === 'resep' && (
            <ResepPage
              items={items}
              customRecipes={customRecipes}
              serverRecipes={serverRecipes}
              onOpenAddRecipe={() => setIsResepAndalanOpen(true)}
            />
          )}

          {activeTab === 'profil' && (
            <ProfilPage
              user={user}
              onUpdateUser={(updated) => {
                const merged = { ...user, ...updated };
                localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(merged));
                setUser(merged);
              }}
              onOpenNotif={() => setIsNotifOpen(true)}
              onOpenAdmin={() => setIsAdminMode(true)}
              onLogout={handleLogout}
            />
          )}
        </div>

        <AddFoodModal
          isOpen={isAddModalOpen}
          editData={editingItem}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSaveFood}
        />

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

        <TrashGuideModal
          item={itemToTrash}
          onConfirm={handleDeleteFood}
          onCancel={() => setItemToTrash(null)}
        />

        <NotificationModal
          isOpen={isNotifOpen}
          onClose={() => setIsNotifOpen(false)}
          items={items}
          notifEnabled={false}
        />

        <ResepAndalanModal
          isOpen={isResepAndalanOpen}
          onClose={() => setIsResepAndalanOpen(false)}
          customRecipes={userCustomRecipes}
          onSaveRecipe={handleSaveCustomRecipe}
          onDeleteRecipe={handleDeleteCustomRecipe}
        />

        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
}