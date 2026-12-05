import React, { useState, useEffect } from 'react';
import SplashScreen from './components/SplashScreen';
import LoginPage from './pages/LoginPage';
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

export default function App() {
  const [user, setUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [isFadingSplash, setIsFadingSplash] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [customRecipes, setCustomRecipes] = useState(INITIAL_CUSTOM_RECIPES);

  // State untuk semua Modal / Pop-up
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemToTrash, setItemToTrash] = useState(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isResepAndalanOpen, setIsResepAndalanOpen] = useState(false);

  // Inisialisasi aplikasi & bangun-kan server Render di latar belakang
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

  // Ambil daftar bahan dari Supabase lewat Backend jika user login dengan id_user asli
  useEffect(() => {
    if (!user?.id_user) return;

    const fetchFoodItems = async () => {
      try {
        const res = await fetch(`${API_URL}/cek-kedaluwarsa-harian?id_user=${user.id_user}`);
        if (!res.ok) return;
        const result = await res.json();

        if (Array.isArray(result.data) && result.data.length > 0) {
          const mappedItems = result.data.map((row) => ({
            id: row.id_food_item,
            nama: row.nama,
            jumlah: `${row.jumlah} pcs`,
            lokasi: 'Kulkas',
            kategori: 'Bahan Makanan',
            sisaHari: row.sisa_hari ?? 3,
            tglKedaluwarsa: row.tanggal_kadaluwarsa,
            foto_url: row.foto_url || null,
          }));
          setItems(mappedItems);
        }
      } catch (err) {
        console.error('Gagal memuat data inventaris dari server:', err);
      }
    };

    fetchFoodItems();
  }, [user]);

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
        <AdminPage onBackToUserApp={() => setIsAdminMode(false)} />
      </div>
    );
  }

  const handleSaveFood = async (foodData) => {
    // 1. Perbarui state UI langsung agar responsif
    setItems((prev) => {
      const exists = prev.some((item) => item.id === foodData.id);
      if (exists) {
        return prev.map((item) => (item.id === foodData.id ? foodData : item));
      }
      return [foodData, ...prev];
    });
    setEditingItem(null);

    // 2. Jika user memiliki id_user & id_location dari backend, kirim ke POST /food-items
    if (user?.id_user && user?.default_location_id && !editingItem) {
      try {
        await fetch(`${API_URL}/food-items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nama: foodData.nama,
            jumlah: foodData.jumlahAngka || 1,
            tanggal_kadaluwarsa: foodData.tanggal_kadaluwarsa,
            foto_url: foodData.foto_url || null,
            id_user: user.id_user,
            id_location: user.default_location_id,
          }),
        });
      } catch (err) {
        console.error('Gagal menyinkronkan bahan baru ke backend:', err);
      }
    }
  };

  const handleDeleteFood = (itemToDelete) => {
    setItems((prev) => prev.filter((item) => item.id !== itemToDelete.id));
    setItemToTrash(null);
    setSelectedItem(null);
  };

  const handleSaveCustomRecipe = (recipeData) => {
    setCustomRecipes((prev) => {
      const exists = prev.some((r) => r.id === recipeData.id);
      if (exists) {
        return prev.map((r) => (r.id === recipeData.id ? recipeData : r));
      }
      return [recipeData, ...prev];
    });
  };

  const handleDeleteCustomRecipe = (id) => {
    setCustomRecipes((prev) => prev.filter((r) => r.id !== id));
  };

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
              onOpenAddRecipe={() => setIsResepAndalanOpen(true)}
            />
          )}

          {activeTab === 'profil' && (
            <ProfilPage
              user={user}
              onUpdateUser={(updated) => setUser(updated)}
              onOpenNotif={() => setIsNotifOpen(true)}
              onOpenAdmin={() => setIsAdminMode(true)}
              onLogout={() => setUser(null)}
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
          customRecipes={customRecipes}
          onSaveRecipe={handleSaveCustomRecipe}
          onDeleteRecipe={handleDeleteCustomRecipe}
        />

        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
}