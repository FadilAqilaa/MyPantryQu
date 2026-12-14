
import React, { useState, useEffect } from 'react';
import { ChevronRight, LogOut, Shield, Check, X } from 'lucide-react';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'https://mypantryqu-api.onrender.com';

export default function ProfilPage({
  user,
  onUpdateUser,
  onOpenNotif,
  onOpenAdmin,
  onLogout,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editNama, setEditNama] = useState(
    user?.nama || user?.username || ''
  );
  const [editUsername, setEditUsername] = useState(
    user?.username || ''
  );

  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [preferenceError, setPreferenceError] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);

  const [notifKedaluwarsa, setNotifKedaluwarsa] = useState(
    user?.notifKedaluwarsa ?? true
  );

  const [izinPerangkat, setIzinPerangkat] = useState(
    user?.izinPerangkat ?? true
  );

  const [satuanDefault, setSatuanDefault] = useState(
    user?.satuanDefault || 'pcs'
  );

  const [lokasiDefault, setLokasiDefault] = useState(
    user?.lokasiDefault || 'Kulkas'
  );

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // ==========================================
  // AMBIL PROFIL DAN PREFERENSI DARI BACKEND
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      if (!user?.access_token || user?.role === 'admin') {
        return;
      }

      try {
        const res = await fetch(`${API_URL}/users/me`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${user.access_token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(
            data.detail || 'Gagal mengambil profil pengguna.'
          );
        }

        const profile = data.user || data;

        if (cancelled) return;

        const updatedUser = {
          ...user,
          nama: profile.nama ?? user.nama,
          username: profile.username ?? user.username,
          satuanDefault: profile.satuanDefault || 'pcs',
          lokasiDefault: profile.lokasiDefault || 'Kulkas',
          notifKedaluwarsa:
            profile.notifKedaluwarsa ?? true,
          izinPerangkat:
            profile.izinPerangkat ?? true,
        };

        setEditNama(updatedUser.nama || '');
        setEditUsername(updatedUser.username || '');

        setNotifKedaluwarsa(
          updatedUser.notifKedaluwarsa
        );

        setIzinPerangkat(
          updatedUser.izinPerangkat
        );

        setSatuanDefault(
          updatedUser.satuanDefault
        );

        setLokasiDefault(
          updatedUser.lokasiDefault
        );

        onUpdateUser(updatedUser);

        setPreferenceError('');
      } catch (error) {
        if (!cancelled) {
          setPreferenceError(
            error.message || 'Gagal memuat preferensi.'
          );
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.access_token, user?.role]);

  // ==========================================
  // SINKRONISASI FORM PROFIL
  // ==========================================

  useEffect(() => {
    if (isEditing) return;

    setEditNama(
      user?.nama || user?.username || ''
    );

    setEditUsername(user?.username || '');
  }, [user?.nama, user?.username, isEditing]);

  // ==========================================
  // BUKA FORM EDIT PROFIL
  // ==========================================

  const openEditForm = () => {
    setEditNama(
      user?.nama || user?.username || ''
    );

    setEditUsername(user?.username || '');

    setFormError('');
    setSavedNotice('');

    setIsEditing(true);
  };

  // ==========================================
  // SIMPAN NAMA DAN USERNAME
  // ==========================================

  const handleSaveProfile = async () => {
    const cleanNama = editNama.trim();

    const cleanUsername = editUsername
      .replace(/\s+/g, '')
      .trim()
      .toLowerCase();

    if (!cleanNama) {
      setFormError('Nama tampilan wajib diisi.');
      return;
    }

    if (!cleanUsername || cleanUsername.length < 3) {
      setFormError('Username minimal 3 karakter.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      let finalNama = cleanNama;
      let finalUsername = cleanUsername;
      let syncedToServer = false;

      if (user?.access_token && user?.role !== 'admin') {
        const res = await fetch(`${API_URL}/users/me`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.access_token}`,
          },
          body: JSON.stringify({
            nama: cleanNama,
            username: cleanUsername,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(
            data.detail || 'Gagal menyimpan profil ke server.'
          );
        }

        const profile = data.user || data;

        finalNama = profile.nama || cleanNama;
        finalUsername = profile.username || cleanUsername;

        syncedToServer = true;
      }

      const updatedUser = {
        ...user,
        nama: finalNama,
        username: finalUsername,
      };

      onUpdateUser(updatedUser);

      setEditNama(finalNama);
      setEditUsername(finalUsername);

      setIsEditing(false);

      setSavedNotice(
        syncedToServer
          ? 'Profil tersimpan ke database'
          : 'Profil diperbarui'
      );

      window.setTimeout(() => {
        setSavedNotice('');
      }, 3000);

    } catch (error) {
      setFormError(
        error.message ||
        'Terjadi kesalahan saat menyimpan profil.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ==========================================
  // SIMPAN PREFERENSI KE DATABASE
  // ==========================================

  const savePreference = async (patch) => {
    if (!user?.access_token || user?.role === 'admin') {
      setPreferenceError(
        'Preferensi hanya dapat disimpan untuk akun pengguna yang terhubung ke server.'
      );

      return false;
    }

    setIsSavingPreferences(true);
    setPreferenceError('');
    setSavedNotice('');

    try {
      const res = await fetch(`${API_URL}/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.access_token}`,
        },
        body: JSON.stringify(patch),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data.detail || 'Gagal menyimpan preferensi.'
        );
      }

      const profile = data.user || data;

      const updatedUser = {
        ...user,

        satuanDefault:
          profile.satuanDefault ??
          user.satuanDefault ??
          'pcs',

        lokasiDefault:
          profile.lokasiDefault ??
          user.lokasiDefault ??
          'Kulkas',

        notifKedaluwarsa:
          profile.notifKedaluwarsa ??
          user.notifKedaluwarsa ??
          true,

        izinPerangkat:
          profile.izinPerangkat ??
          user.izinPerangkat ??
          true,
      };

      if (patch.satuanDefault !== undefined) {
        updatedUser.satuanDefault = profile.satuanDefault;
        setSatuanDefault(profile.satuanDefault);
      }

      if (patch.lokasiDefault !== undefined) {
        updatedUser.lokasiDefault = profile.lokasiDefault;
        setLokasiDefault(profile.lokasiDefault);
      }

      if (patch.notifKedaluwarsa !== undefined) {
        updatedUser.notifKedaluwarsa =
          profile.notifKedaluwarsa;

        setNotifKedaluwarsa(
          profile.notifKedaluwarsa
        );
      }

      if (patch.izinPerangkat !== undefined) {
        updatedUser.izinPerangkat =
          profile.izinPerangkat;

        setIzinPerangkat(
          profile.izinPerangkat
        );
      }

      onUpdateUser(updatedUser);

      setSavedNotice('Preferensi tersimpan');

      window.setTimeout(() => {
        setSavedNotice('');
      }, 2500);

      return true;

    } catch (error) {
      setPreferenceError(
        error.message || 'Gagal menyimpan preferensi.'
      );

      return false;

    } finally {
      setIsSavingPreferences(false);
    }
  };

  // ==========================================
  // TOGGLE PREFERENSI
  // ==========================================

  const togglePreference = (key, currentValue) => {
    savePreference({
      [key]: !currentValue,
    });
  };

  // ==========================================
  // AVATAR INISIAL PENGGUNA
  // ==========================================

  const renderAvatar = (
    fallbackName,
    sizeClass = 'w-14 h-14 text-xl'
  ) => (
    <div
      className={`${sizeClass} bg-[#2D7A53] rounded-full flex items-center justify-center text-white font-bold shrink-0`}
    >
      {(fallbackName || 'U').charAt(0).toUpperCase()}
    </div>
  );

  // ==========================================
  // TAMPILAN PROFIL
  // ==========================================

  return (
    <div className="pb-24 px-5 pt-7">

      {/* HEADER */}

      <div className="flex items-center justify-between gap-2 mb-5">
        <h1 className="text-2xl font-bold text-gray-800">
          Profil
        </h1>

        {savedNotice && (
          <span className="text-[11px] font-semibold text-[#2D7A53] bg-[#E8F3ED] px-2.5 py-1 rounded-full">
            {savedNotice}
          </span>
        )}
      </div>

      {/* KARTU PROFIL */}

      <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 mb-6">

        {!isEditing ? (
          <div className="flex items-center gap-3.5">

            {renderAvatar(
              user?.nama || user?.username
            )}

            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-gray-800 truncate">
                {user?.nama ||
                  user?.username ||
                  'Pengguna MyPantryQ'}
              </h2>

              <p className="text-xs text-gray-500 truncate">
                @{user?.username || 'pengguna'}
              </p>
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

            {/* NAMA TAMPILAN */}

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Nama Tampilan
              </label>

              <input
                type="text"
                value={editNama}
                onChange={(e) =>
                  setEditNama(e.target.value)
                }
                placeholder="Nama lengkap atau panggilan"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53]"
              />
            </div>

            {/* USERNAME */}

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Username
              </label>

              <input
                type="text"
                value={editUsername}
                onChange={(e) =>
                  setEditUsername(
                    e.target.value.replace(/\s+/g, '')
                  )
                }
                placeholder="username_kamu"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53]"
              />
            </div>

            {/* TOMBOL EDIT */}

            <div className="flex justify-end gap-2 pt-1">

              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setIsEditing(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 flex items-center gap-1"
              >
                <X size={14} />
                Batal
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveProfile}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2D7A53] text-white flex items-center gap-1 disabled:opacity-60"
              >
                <Check size={14} />
                {isSaving ? 'Menyimpan...' : 'Simpan'}
              </button>

            </div>
          </div>
        )}
      </div>

      {/* ERROR PREFERENSI */}

      {preferenceError && (
        <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-600">
          {preferenceError}
        </div>
      )}

      {/* NOTIFIKASI */}

      <h3 className="text-sm font-bold text-gray-800 mb-3">
        Notifikasi
      </h3>

      <div className="bg-white rounded-3xl divide-y divide-gray-100 shadow-sm border border-gray-100 mb-6">

        {/* PERINGATAN KEDALUWARSA */}

        <div className="p-4 flex items-center justify-between">

          <span className="text-sm font-semibold text-gray-700">
            Peringatan kedaluwarsa
          </span>

          <button
            type="button"
            disabled={isSavingPreferences}
            onClick={() =>
              togglePreference(
                'notifKedaluwarsa',
                notifKedaluwarsa
              )
            }
            className={`w-11 h-6 rounded-full transition-colors p-0.5 disabled:opacity-50 ${
              notifKedaluwarsa
                ? 'bg-[#2D7A53]'
                : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                notifKedaluwarsa
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* WAKTU PENGINGAT */}

        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-700">
              Ingatkan sebelum
            </p>

            <p className="text-xs text-gray-400 mt-0.5">
              3 hari sebelum kedaluwarsa
            </p>
          </div>

          <ChevronRight size={18} className="text-gray-400" />
        </div>

        {/* IZIN NOTIFIKASI PERANGKAT */}

        <div className="p-4 flex items-center justify-between">

          <span className="text-sm font-semibold text-gray-700">
            Izin notifikasi perangkat
          </span>

          <button
            type="button"
            disabled={isSavingPreferences}
            onClick={() =>
              togglePreference(
                'izinPerangkat',
                izinPerangkat
              )
            }
            className={`w-11 h-6 rounded-full transition-colors p-0.5 disabled:opacity-50 ${
              izinPerangkat
                ? 'bg-[#2D7A53]'
                : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                izinPerangkat
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* RIWAYAT NOTIFIKASI */}

        <button
          type="button"
          onClick={onOpenNotif}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors rounded-b-3xl"
        >
          <span className="text-sm font-semibold text-[#2D7A53]">
            Lihat riwayat notifikasi
          </span>

          <ChevronRight size={18} className="text-[#2D7A53]" />
        </button>

      </div>

      {/* PREFERENSI */}

      <h3 className="text-sm font-bold text-gray-800 mb-3">
        Preferensi
      </h3>

      <div className="bg-white rounded-3xl divide-y divide-gray-100 shadow-sm border border-gray-100 mb-6">

        {/* SATUAN DEFAULT */}

        <button
          type="button"
          disabled={isSavingPreferences}
          onClick={() => {
            const next =
              satuanDefault === 'pcs'
                ? 'gram'
                : satuanDefault === 'gram'
                  ? 'liter'
                  : 'pcs';

            savePreference({
              satuanDefault: next,
            });
          }}
          className="w-full p-4 flex items-center justify-between text-left disabled:opacity-50"
        >
          <div>
            <p className="text-sm font-semibold text-gray-700">
              Satuan default
            </p>

            <p className="text-xs text-gray-400 mt-0.5">
              {satuanDefault}
            </p>
          </div>

          <ChevronRight size={18} className="text-gray-400" />
        </button>

        {/* LOKASI DEFAULT */}

        <button
          type="button"
          disabled={isSavingPreferences}
          onClick={() => {
            const next =
              lokasiDefault === 'Kulkas'
                ? 'Freezer'
                : lokasiDefault === 'Freezer'
                  ? 'Rak dapur'
                  : 'Kulkas';

            savePreference({
              lokasiDefault: next,
            });
          }}
          className="w-full p-4 flex items-center justify-between text-left disabled:opacity-50"
        >
          <div>
            <p className="text-sm font-semibold text-gray-700">
              Lokasi penyimpanan default
            </p>

            <p className="text-xs text-gray-400 mt-0.5">
              {lokasiDefault}
            </p>
          </div>

          <ChevronRight size={18} className="text-gray-400" />
        </button>

      </div>

      {/* DASHBOARD ADMIN */}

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

      {/* KELUAR AKUN */}

      <button
        type="button"
        onClick={() => setShowLogoutConfirm(true)}
        className="w-full py-3.5 px-4 bg-red-50 text-red-600 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
      >
        <LogOut size={18} />
        <span>Keluar dari Akun</span>
      </button>

      {/* MODAL KONFIRMASI LOGOUT */}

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
