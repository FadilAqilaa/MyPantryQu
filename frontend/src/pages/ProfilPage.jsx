import React, { useState, useEffect, useRef } from 'react';
import { ChevronRight, LogOut, Shield, Check, X, Camera } from 'lucide-react';

export default function ProfilPage({
  user,
  onUpdateUser,
  onOpenNotif,
  onOpenAdmin,
  onLogout,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editNama, setEditNama] = useState(user?.nama || user?.username || '');
  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editFoto, setEditFoto] = useState(user?.foto_profil || '');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  const [notifKedaluwarsa, setNotifKedaluwarsa] = useState(true);
  const [izinPerangkat, setIzinPerangkat] = useState(true);
  const [satuanDefault, setSatuanDefault] = useState('pcs');
  const [lokasiDefault, setLokasiDefault] = useState('Kulkas');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    setEditNama(user?.nama || user?.username || '');
    setEditUsername(user?.username || '');
    setEditEmail(user?.email || '');
    setEditFoto(user?.foto_profil || '');
  }, [user]);

  const openEditForm = () => {
    setEditNama(user?.nama || user?.username || '');
    setEditUsername(user?.username || '');
    setEditEmail(user?.email || '');
    setEditFoto(user?.foto_profil || '');
    setFormError('');
    setIsEditing(true);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('File harus berupa gambar (JPG, PNG, WEBP, dll).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFormError('Ukuran foto maksimal 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setEditFoto(String(reader.result || ''));
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = () => {
    const cleanNama = editNama.trim();
    const cleanUsername = editUsername.trim();
    const cleanEmail = editEmail.trim();

    if (!cleanNama) {
      setFormError('Nama tampilan wajib diisi.');
      return;
    }

    if (!cleanUsername) {
      setFormError('Username wajib diisi.');
      return;
    }

    if (cleanUsername.includes(' ')) {
      setFormError('Username tidak boleh mengandung spasi.');
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Format email tidak valid.');
      return;
    }

    onUpdateUser({
      ...user,
      nama: cleanNama,
      username: cleanUsername,
      email: cleanEmail,
      foto_profil: editFoto || null,
    });
    setFormError('');
    setIsEditing(false);
  };

  const renderAvatar = (src, fallbackName, sizeClass = 'w-14 h-14 text-xl') => {
    if (src) {
      return (
        <img
          src={src}
          alt={fallbackName}
          className={`${sizeClass} rounded-full object-cover border border-gray-200 shrink-0`}
        />
      );
    }

    return (
      <div
        className={`${sizeClass} bg-[#2D7A53] rounded-full flex items-center justify-center text-white font-bold shrink-0`}
      >
        {(fallbackName || 'U').charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div className="pb-24 px-5 pt-7">
      <h1 className="text-2xl font-bold text-gray-800 mb-5">Profil</h1>

      {/* Kartu Profil Pengguna Dinamis */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 mb-6">
        {!isEditing ? (
          <div className="flex items-center gap-3.5">
            {renderAvatar(user?.foto_profil, user?.nama || user?.username)}
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-gray-800 truncate">
                {user?.nama || user?.username || 'Pengguna MyPantryQ'}
              </h2>
              <p className="text-xs text-gray-500 truncate">
                @{user?.username || 'pengguna'}
              </p>
              {user?.email && (
                <p className="text-xs text-gray-400 truncate mt-0.5">{user.email}</p>
              )}
            </div>
            <button
              type="button"
              onClick={openEditForm}
              className="px-4 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Edit
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {formError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-100 text-xs text-red-600 font-medium">
                {formError}
              </div>
            )}

            {/* Edit Foto Profil */}
            <div className="flex items-center gap-3.5 pb-1">
              {renderAvatar(editFoto, editNama || editUsername, 'w-16 h-16 text-xl')}
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#E8F3ED] text-[#2D7A53] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#d8ece1]"
                >
                  <Camera size={14} /> Ganti Foto
                </button>
                {editFoto && (
                  <button
                    type="button"
                    onClick={() => setEditFoto('')}
                    className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Nama Tampilan
              </label>
              <input
                type="text"
                value={editNama}
                onChange={(e) => setEditNama(e.target.value)}
                placeholder="Nama lengkap atau panggilan"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Username
              </label>
              <input
                type="text"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                placeholder="username_kamu"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Email
              </label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setIsEditing(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 flex items-center gap-1"
              >
                <X size={14} /> Batal
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2D7A53] text-white flex items-center gap-1"
              >
                <Check size={14} /> Simpan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bagian Notifikasi */}
      <h3 className="text-sm font-bold text-gray-800 mb-3">Notifikasi</h3>
      <div className="bg-white rounded-3xl divide-y divide-gray-100 shadow-sm border border-gray-100 mb-6">
        <div className="p-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Peringatan kedaluwarsa</span>
          <button
            type="button"
            onClick={() => setNotifKedaluwarsa((prev) => !prev)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              notifKedaluwarsa ? 'bg-[#2D7A53]' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                notifKedaluwarsa ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-700">Ingatkan sebelum</p>
            <p className="text-xs text-gray-400 mt-0.5">3 hari sebelum kedaluwarsa</p>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </div>

        <div className="p-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Izin notifikasi perangkat</span>
          <button
            type="button"
            onClick={() => setIzinPerangkat((prev) => !prev)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              izinPerangkat ? 'bg-[#2D7A53]' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                izinPerangkat ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNotif}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors rounded-b-3xl"
        >
          <span className="text-sm font-semibold text-[#2D7A53]">Lihat riwayat notifikasi</span>
          <ChevronRight size={18} className="text-[#2D7A53]" />
        </button>
      </div>

      {/* Bagian Preferensi */}
      <h3 className="text-sm font-bold text-gray-800 mb-3">Preferensi</h3>
      <div className="bg-white rounded-3xl divide-y divide-gray-100 shadow-sm border border-gray-100 mb-6">
        <button
          type="button"
          onClick={() =>
            setSatuanDefault((prev) => (prev === 'pcs' ? 'gram' : prev === 'gram' ? 'liter' : 'pcs'))
          }
          className="w-full p-4 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-semibold text-gray-700">Satuan default</p>
            <p className="text-xs text-gray-400 mt-0.5">{satuanDefault}</p>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </button>

        <button
          type="button"
          onClick={() =>
            setLokasiDefault((prev) =>
              prev === 'Kulkas' ? 'Freezer' : prev === 'Freezer' ? 'Rak dapur' : 'Kulkas'
            )
          }
          className="w-full p-4 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-semibold text-gray-700">Lokasi penyimpanan default</p>
            <p className="text-xs text-gray-400 mt-0.5">{lokasiDefault}</p>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </button>
      </div>

      {/* Akses Dashboard Admin (Hanya muncul jika role === 'admin') */}
      {user?.role === 'admin' && (
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-full mb-3 py-3.5 px-4 bg-[#E8F3ED] text-[#2D7A53] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#d8ece1] transition-colors"
        >
          <Shield size={18} />
          <span>Buka Dashboard Admin</span>
        </button>
      )}

      {/* Tombol Keluar (Memunculkan Pop-up Konfirmasi) */}
      <button
        type="button"
        onClick={() => setShowLogoutConfirm(true)}
        className="w-full py-3.5 px-4 bg-red-50 text-red-600 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
      >
        <LogOut size={18} />
        <span>Keluar dari Akun</span>
      </button>

      {/* Modal Pop-up Konfirmasi Keluar */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center px-6 max-w-md mx-auto">
          <div className="bg-white rounded-3xl p-6 w-full shadow-xl border border-gray-100 animate-logo-pop">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <LogOut size={24} />
            </div>

            <h3 className="text-base font-bold text-gray-800 text-center">
              Keluar dari Akun?
            </h3>
            <p className="text-xs text-gray-500 text-center mt-1.5 leading-relaxed">
              Apakah Anda yakin ingin keluar dari akun{' '}
              <span className="font-semibold text-gray-700">
                {user?.nama || user?.username || 'ini'}
              </span>
              ? Anda harus masuk kembali untuk mengakses catatan bahan makananmu.
            </p>

            <div className="grid grid-cols-2 gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="py-2.5 px-4 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}