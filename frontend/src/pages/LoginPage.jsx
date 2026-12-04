import React, { useState } from 'react';
import { Leaf, Check, Lock, User, Eye, EyeOff, ArrowRight } from 'lucide-react';

const STORAGE_KEY = 'mypantryq_registered_users';

// Akun bawaan untuk kebutuhan demo/testing awal (password 11 karakter)
const DEFAULT_ACCOUNTS = [
  {
    username: 'kelompok6',
    password: 'password123',
    role: 'admin',
  },
];

export default function LoginPage({ onLogin }) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      setErrorMsg('Username dan kata sandi wajib diisi.');
      return;
    }

    if (cleanUsername.includes(' ')) {
      setErrorMsg('Username tidak boleh mengandung spasi.');
      return;
    }

    const accounts = getSavedAccounts();

    if (isRegisterMode) {
      if (cleanUsername.length < 3) {
        setErrorMsg('Username minimal 3 karakter.');
        return;
      }
      if (cleanPassword.length < 8) {
        setErrorMsg('Kata sandi minimal 8 karakter.');
        return;
      }

      // Cek apakah username sudah dipakai
      const isAlreadyRegistered = accounts.some(
        (acc) => acc.username.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (isAlreadyRegistered) {
        setErrorMsg('Username sudah digunakan. Silakan pilih username lain.');
        return;
      }

      // Simpan akun baru ke localStorage (selalu role: 'user')
      const newUser = {
        username: cleanUsername,
        password: cleanPassword,
        role: 'user',
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify([...accounts, newUser]));

      onLogin({
        nama: newUser.username,
        username: newUser.username,
        role: newUser.role,
      });
      return;
    }

    // Mode Masuk (Login): wajib cocok dengan akun terdaftar
    const matchedAccount = accounts.find(
      (acc) => acc.username.toLowerCase() === cleanUsername.toLowerCase()
    );

    if (!matchedAccount) {
      setErrorMsg('Username tidak ditemukan. Silakan buat akun terlebih dahulu.');
      return;
    }

    if (matchedAccount.password !== cleanPassword) {
      setErrorMsg('Kata sandi salah. Silakan periksa kembali.');
      return;
    }

    onLogin({
      nama: matchedAccount.username,
      username: matchedAccount.username,
      role: matchedAccount.role,
    });
  };

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
    setErrorMsg('');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#F8F9F8] flex flex-col justify-center px-6 py-10 shadow-2xl">
      {/* Header & Logo */}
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

      {/* Card Form */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        {/* Tab Switcher Masuk / Buat Akun */}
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
          {/* Input Username */}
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
                placeholder={isRegisterMode ? 'Contoh: aqso25' : 'Masukkan username'}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2D7A53] focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Input Kata Sandi */}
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
            className="w-full py-3 bg-[#2D7A53] hover:bg-[#236342] text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] mt-2"
          >
            <span>{isRegisterMode ? 'Daftar & Masuk' : 'Masuk'}</span>
            <ArrowRight size={18} />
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