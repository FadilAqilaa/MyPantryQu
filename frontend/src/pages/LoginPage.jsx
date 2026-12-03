import React, { useState } from 'react';
import { Leaf, Check } from 'lucide-react';

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();

    if (!cleanUser || !password.trim()) {
      setError('Username dan password wajib diisi!');
      return;
    }

    // Akun 1: Admin + User (Kelompok 6)
    if (cleanUser === 'kelompok6' && password === '123') {
      setError('');
      onLogin({
        name: 'Kelompok 6',
        username: 'kelompok6',
        email: 'kelompok6@student.upi.edu',
        role: 'admin',
      });
      return;
    }

    // Akun 2: User Biasa (Tanpa Akses Admin)
    if (cleanUser === 'user' && password === '123') {
      setError('');
      onLogin({
        name: 'User',
        username: 'user',
        email: 'user@student.upi.edu',
        role: 'user',
      });
      return;
    }

    setError('Username atau password salah!');
  };

  return (
    <div className="min-h-screen bg-[#F8F9F8] flex flex-col justify-center px-6 py-10 max-w-md mx-auto">
      <div className="w-16 h-16 bg-[#2D7A53] rounded-2xl flex items-center justify-center relative mb-6 shadow-sm">
        <Leaf className="text-white" size={32} />
        <Check className="text-[#2D7A53] absolute" size={14} strokeWidth={3} />
        <span className="w-2 h-2 bg-[#A7E399] rounded-full absolute bottom-3 right-3"></span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Masuk ke MyPantryQ</h1>
      <p className="text-sm text-gray-500 mt-1 mb-8">
        Kelola bahan makananmu, kurangi yang terbuang.
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-600 text-xs font-medium border border-red-100">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-800 mb-1.5">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Masukkan username"
            className="w-full px-4 py-3.5 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-800 mb-1.5">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            className="w-full px-4 py-3.5 rounded-xl bg-white border border-gray-200 text-sm text-gray-800 focus:outline-none focus:border-[#2D7A53]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => alert('Fitur reset password akan tersedia segera.')}
            className="text-xs font-semibold text-[#2D7A53] hover:underline"
          >
            Lupa password?
          </button>
        </div>

        <button
          type="submit"
          className="w-full bg-[#2D7A53] hover:bg-[#246343] text-white font-semibold py-3.5 rounded-xl text-sm transition-colors shadow-sm mt-2"
        >
          Masuk
        </button>
      </form>

      <p className="text-center text-xs text-gray-500 mt-6">
        Belum punya akun?{' '}
        <button
          type="button"
          onClick={() => alert('Halaman Daftar akan terhubung ke endpoint Register Backend.')}
          className="text-[#2D7A53] font-semibold hover:underline"
        >
          Daftar
        </button>
      </p>
    </div>
  );
}
