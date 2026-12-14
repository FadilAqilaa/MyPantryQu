import React, { useState } from 'react';
import { Leaf, Check, Lock, User, Eye, EyeOff, ArrowRight } from 'lucide-react';

const DEFAULT_API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';
const DEFAULT_LOCATION_ID = 'd9162426-e92a-4d60-b435-dd96042d0ed3';
const STORAGE_KEY = 'mypantryq_registered_users';
export const SESSION_STORAGE_KEY = 'mypantryq_active_session';

const DEFAULT_ACCOUNTS = [
  {
    username: 'kelompok6',
    password: 'password123',
    role: 'admin',
  },
];

export default function LoginPage({
  onLogin,
  onLoginSuccess,
  apiUrl,
  fallbackLocationId,
}) {
  const activeApiUrl = apiUrl || DEFAULT_API_URL;
  const activeLocationId = fallbackLocationId || DEFAULT_LOCATION_ID;

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const getSavedAccounts = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_ACCOUNTS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACCOUNTS;
    } catch {
      return DEFAULT_ACCOUNTS;
    }
  };

  const saveLocalAccount = (newAccount) => {
    try {
      const current = getSavedAccounts();
      const filtered = current.filter(
        (acc) => acc.username.toLowerCase() !== newAccount.username.toLowerCase()
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...filtered, newAccount]));
    } catch {
      // Abaikan error penyimpanan lokal jika storage diblokir browser
    }
  };

  const completeLogin = (userPayload) => {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userPayload));
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userPayload));
    } catch {
      // Abaikan jika storage tidak tersedia
    }

    if (typeof onLogin === 'function') {
      onLogin(userPayload);
    }
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(userPayload);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();
    const cleanNama = nama.trim() || cleanUsername;

    if (!cleanUsername || !cleanPassword) {
      setErrorMsg('Username dan kata sandi wajib diisi.');
      return;
    }

    if (cleanUsername.includes(' ')) {
      setErrorMsg('Username tidak boleh mengandung spasi.');
      return;
    }

    if (isRegisterMode) {
      if (cleanUsername.length < 3) {
        setErrorMsg('Username minimal 3 karakter.');
        return;
      }
      if (cleanPassword.length < 8) {
        setErrorMsg('Kata sandi minimal 8 karakter.');
        return;
      }
    }

    setIsLoading(true);

    try {
      if (isRegisterMode) {
        try {
          // 1. Register ke Backend FastAPI
          const regRes = await fetch(`${activeApiUrl}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nama: cleanNama,
              username: cleanUsername,
              password: cleanPassword,
              location_id: activeLocationId,
            }),
          });

          const regData = await regRes.json().catch(() => ({}));
          if (!regRes.ok) {
            throw new Error(regData.detail || 'Gagal mendaftar akun baru.');
          }

          // 2. Langsung login otomatis setelah register untuk mendapatkan access_token
          const loginRes = await fetch(`${activeApiUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: cleanUsername,
              password: cleanPassword,
            }),
          });

          const loginData = await loginRes.json().catch(() => ({}));
          const payload = {
            id_user: loginData.user?.id || regData.user?.id_user || Date.now(),
            nama: loginData.user?.nama || cleanNama,
            username: loginData.user?.username || cleanUsername,
            role: loginData.user?.role || 'user',
            access_token: loginData.access_token || null,
          };

          saveLocalAccount({
            username: cleanUsername,
            password: cleanPassword,
            nama: payload.nama,
            role: payload.role,
          });
          completeLogin(payload);
          return;
        } catch (apiErr) {
          // Jika server backend sedang tidak merespons / gagal jaringan, simpan akun lokal agar tetap bisa masuk
          const isNetworkError =
            apiErr instanceof TypeError ||
            /fetch|network|failed to fetch|load failed/i.test(apiErr?.message || '');

          if (!isNetworkError) {
            throw apiErr;
          }

          const localUser = {
            id_user: Date.now(),
            nama: cleanNama,
            username: cleanUsername,
            role: 'user',
            access_token: null,
          };
          saveLocalAccount({
            username: cleanUsername,
            password: cleanPassword,
            nama: cleanNama,
            role: 'user',
          });
          completeLogin(localUser);
          return;
        }
      }

      // Mode Login ke Backend FastAPI
      let backendErrorDetail = '';
      try {
        const res = await fetch(`${activeApiUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: cleanUsername,
            password: cleanPassword,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.access_token) {
          completeLogin({
            id_user: data.user?.id,
            nama: data.user?.nama || cleanUsername,
            username: data.user?.username || cleanUsername,
            role: data.user?.role || 'user',
            access_token: data.access_token,
          });
          return;
        }

        backendErrorDetail = data.detail || '';
      } catch {
        // Lanjut cek akun lokal jika request ke backend gagal
      }

      // Cek akun demo atau akun yang tersimpan di lokal
      const accounts = getSavedAccounts();
      const localMatch = accounts.find(
        (acc) =>
          acc.username.toLowerCase() === cleanUsername.toLowerCase() &&
          acc.password === cleanPassword
      );

      if (localMatch) {
        completeLogin({
          id_user: localMatch.id_user || Date.now(),
          nama: localMatch.nama || localMatch.username,
          username: localMatch.username,
          role: localMatch.role || 'user',
          access_token: null,
        });
        return;
      }

      throw new Error(backendErrorDetail || 'Username atau kata sandi salah.');
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan koneksi ke server.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
    setErrorMsg('');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#F8F9F8] flex flex-col justify-center px-6 py-10 shadow-2xl">
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-16 h-16 bg-[#2D7A53] rounded-2xl flex items-center justify-center relative shadow-md mb-4">
          <Leaf className="text-white" size={32} />
          <Check className="text-[#2D7A53] absolute" size={14} strokeWidth={3.5} />
          <span className="w-2.5 h-2.5 bg-[#A7E399] rounded-full absolute bottom-2.5 right-2.5"></span>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 tracking-tight">MyPantryQ</h1>
        <p className="text-sm text-gray-500 mt-1">
          {isRegisterMode
            ? 'Buat akun baru untuk mulai mencatat stok dapurmu'
            : 'Kelola bahan makanan, kurangi sisa terbuang'}
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(false);
              setErrorMsg('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all ${
              !isRegisterMode
                ? 'bg-white text-[#2D7A53] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(true);
              setErrorMsg('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition-all ${
              isRegisterMode
                ? 'bg-white text-[#2D7A53] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Buat Akun
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-600 font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegisterMode && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Nama Lengkap
              </label>
              <div className="relative">
                <User
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: MyPantryQ"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53] focus:bg-white transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isRegisterMode ? 'Contoh: mypantryq' : 'Masukkan username'}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegisterMode ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#2D7A53] hover:bg-[#236342] disabled:opacity-60 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] mt-2"
          >
            <span>
              {isLoading
                ? 'Menghubungkan...'
                : isRegisterMode
                ? 'Daftar & Masuk'
                : 'Masuk'}
            </span>
            {!isLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-5">
          {isRegisterMode ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
          <button
            type="button"
            onClick={toggleMode}
            className="text-[#2D7A53] font-semibold hover:underline"
          >
            {isRegisterMode ? 'Masuk di sini' : 'Buat akun baru'}
          </button>
        </p>
      </div>
    </div>
  );
}