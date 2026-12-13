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
  const [showSplash, setShowSplash] = useState(true);
  const [session, setSession] = useState(() => {
    try {
      const saved =
        sessionStorage.getItem(SESSION_STORAGE_KEY) ||
        localStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [activeTab, setActiveTab] = useState('home');
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [customRecipes, setCustomRecipes] = useState(INITIAL_CUSTOM_RECIPES);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTrashModalOpen, setIsTrashModalOpen] = useState(false);
  const [trashTargetItem, setTrashTargetItem] = useState(null);
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [isResepAndalanOpen, setIsResepAndalanOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2500);
  };

  const handleAddItem = (newItem) => {
    const sisaHari = computeRemainingDays(newItem.tglKedaluwarsa, 3);
    const created = {
      id: Date.now(),
      nama: newItem.nama,
      jumlah: newItem.jumlah,
      lokasi: normalizeLocationLabel(newItem.lokasi),
      kategori: newItem.kategori || 'Lainnya',
      sisaHari,
      tglBeli: newItem.tglBeli || 'Hari ini',
      tglKedaluwarsa: newItem.tglKedaluwarsa || '-',
      foto_url: newItem.foto_url || null,
    };
    setItems((prev) => [created, ...prev]);
    setIsAddModalOpen(false);
    showToast(`"${created.nama}" ditambahkan ke inventaris.`);
  };

  const handleDeleteItem = (itemId) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    setSelectedItem(null);
    showToast('Bahan dihapus dari inventaris.');
  };

  const handleOpenTrashGuide = (item = null) => {
    setTrashTargetItem(item);
    setIsTrashModalOpen(true);
  };

  const handleAuthSuccess = (userSession) => {
    setSession(userSession);
    setActiveTab(userSession?.role === 'admin' ? 'admin' : 'home');
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Abaikan jika storage tidak tersedia
    }
    setSession(null);
    setActiveTab('home');
  };

  if (showSplash) {
    return <SplashScreen />;
  }

  if (!session) {
    return (
      <LoginPage
        apiUrl={API_URL}
        fallbackLocationId={FALLBACK_LOCATION_ID}
        onLogin={handleAuthSuccess}
        onLoginSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '84px', backgroundColor: '#f8fafc', color: '#0f172a' }}>
      <header
        style={{
          position: 'relative',
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <strong style={{ fontSize: '18px' }}>MyPantryQu</strong>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setIsNotifModalOpen(true)}>
            Notifikasi
          </button>
          <button type="button" onClick={() => handleOpenTrashGuide(null)}>
            Panduan Sampah
          </button>
          <button type="button" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </header>

      {toastMessage && (
        <div
          role="status"
          style={{
            margin: '10px 16px 0',
            padding: '10px 14px',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: '14px',
          }}
        >
          {toastMessage}
        </div>
      )}

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '16px' }}>
        {activeTab === 'home' && (
          <HomePage
            items={items}
            customRecipes={customRecipes}
            onNavigate={setActiveTab}
            onSelectItem={setSelectedItem}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onOpenNotifModal={() => setIsNotifModalOpen(true)}
            onOpenResepAndalan={() => setIsResepAndalanOpen(true)}
            onOpenTrashGuide={handleOpenTrashGuide}
          />
        )}
        {activeTab === 'inventaris' && (
          <InventarisPage
            items={items}
            onSelectItem={setSelectedItem}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onOpenTrashGuide={handleOpenTrashGuide}
          />
        )}
        {activeTab === 'resep' && (
          <ResepPage
            items={items}
            customRecipes={customRecipes}
            onOpenAddRecipe={() => setIsResepAndalanOpen(true)}
            onOpenResepAndalan={() => setIsResepAndalanOpen(true)}
          />
        )}
        {activeTab === 'profil' && (
          <ProfilPage
            session={session}
            onUpdateSession={setSession}
            onOpenTrashGuide={() => handleOpenTrashGuide(null)}
          />
        )}
        {activeTab === 'admin' && (
          <AdminPage
            customRecipes={customRecipes}
            onAddRecipe={(recipe) => {
              setCustomRecipes((prev) => [recipe, ...prev]);
              showToast(`Resep "${recipe.nama || recipe.nama_resep || 'baru'}" ditambahkan.`);
            }}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        setActiveTab={setActiveTab}
        isAdmin={session?.role === 'admin'}
      />

      <AddFoodModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddItem={handleAddItem}
      />

      <DetailFoodModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onDelete={handleDeleteItem}
        onOpenTrashGuide={(item) => {
          setSelectedItem(null);
          handleOpenTrashGuide(item);
        }}
      />

      <TrashGuideModal
        isOpen={isTrashModalOpen}
        item={trashTargetItem}
        onClose={() => {
          setIsTrashModalOpen(false);
          setTrashTargetItem(null);
        }}
      />

      <NotificationModal
        isOpen={isNotifModalOpen}
        items={items}
        onClose={() => setIsNotifModalOpen(false)}
      />

      <ResepAndalanModal
        isOpen={isResepAndalanOpen}
        items={items}
        customRecipes={customRecipes}
        onClose={() => setIsResepAndalanOpen(false)}
      />
    </div>
  );
}