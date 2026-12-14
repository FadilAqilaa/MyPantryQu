import React, { useState, useEffect } from 'react';
import { Leaf, Check, ArrowLeft, Plus, Trash2 } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://mypantryqu-api.onrender.com';

export default function AdminPage({ user, onBackToUserApp }) {
  const [activeMenu, setActiveMenu] = useState('jenis_bahan');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Menu 1: Master Jenis Bahan (FR-08 - Terhubung Database)
  const [foodStandards, setFoodStandards] = useState([]);
  const [newJenis, setNewJenis] = useState('');
  const [newMasaSimpanHari, setNewMasaSimpanHari] = useState('');

  // Menu 2: Resep Bawaan (UC-07)
  const [adminRecipes, setAdminRecipes] = useState([]);
  const [resepNama, setResepNama] = useState('');
  const [resepBahan, setResepBahan] = useState('');
  const [resepLangkah, setResepLangkah] = useState('');

  // Menu 3: Info Pemilahan Sampah (UC-09)
  const [wasteGuides, setWasteGuides] = useState([]);
  const [jenisSampah, setJenisSampah] = useState('Organik');
  const [intruksiSampah, setIntruksiSampah] = useState('');

  // Menu 4: Data Pengguna (UC-10)
  const [usersList, setUsersList] = useState([]);

  const hasAdminToken = Boolean(user?.access_token && user?.role === 'admin');

  const authHeaders = {
    'Content-Type': 'application/json',
    ...(user?.access_token ? { Authorization: `Bearer ${user.access_token}` } : {}),
  };

  useEffect(() => {
    const fetchAdminMenuData = async () => {
      setErrorMsg('');
      setSuccessMsg('');

      if (activeMenu === 'jenis_bahan') {
        setIsLoading(true);
        try {
          const url = hasAdminToken
            ? `${API_URL}/admin/jenis-bahan`
            : `${API_URL}/jenis-bahan`;
          const res = await fetch(url, hasAdminToken ? { headers: authHeaders } : undefined);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.detail || 'Gagal memuat master jenis bahan.');
          const list = Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : [];
          setFoodStandards(list);
        } catch (err) {
          setErrorMsg(err.message);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      if (activeMenu === 'info_sampah') {
        setIsLoading(true);
        try {
          const res = await fetch(`${API_URL}/waste-guides`);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.detail || 'Gagal memuat panduan sampah.');
          setWasteGuides(Array.isArray(data.data) ? data.data : []);
        } catch (err) {
          setErrorMsg(err.message);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      if (activeMenu === 'resep_bawaan') {
        if (!hasAdminToken) {
          setErrorMsg('Login menggunakan akun admin database (username: admin) untuk menyinkronkan resep bawaan.');
          return;
        }
        setIsLoading(true);
        try {
          const res = await fetch(`${API_URL}/admin/recipes`, { headers: authHeaders });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.detail || 'Gagal memuat resep bawaan.');
          setAdminRecipes(Array.isArray(data.data) ? data.data : []);
        } catch (err) {
          setErrorMsg(err.message);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      if (activeMenu === 'data_pengguna') {
        if (!hasAdminToken) {
          setErrorMsg('Login menggunakan akun admin database (username: admin) untuk melihat data pengguna.');
          return;
        }
        setIsLoading(true);
        try {
          const res = await fetch(`${API_URL}/admin/users`, { headers: authHeaders });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.detail || 'Gagal memuat data pengguna.');
          setUsersList(Array.isArray(data.data) ? data.data : []);
        } catch (err) {
          setErrorMsg(err.message);
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchAdminMenuData();
  }, [activeMenu, hasAdminToken]);

  const handleAddStandard = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanJenis = newJenis.trim();
    const hariInt = parseInt(newMasaSimpanHari, 10);

    if (!cleanJenis || Number.isNaN(hariInt) || hariInt < 0) {
      setErrorMsg('Nama jenis bahan dan masa simpan (angka hari >= 0) wajib diisi.');
      return;
    }

    if (!hasAdminToken) {
      setErrorMsg('Login menggunakan akun admin database (username: admin) untuk menambah jenis bahan.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/jenis-bahan`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          nama_jenis: cleanJenis,
          masa_simpan_hari: hariInt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menambahkan jenis bahan.');

      setFoodStandards((prev) =>
        [...prev, data].sort((a, b) => (a.nama_jenis || '').localeCompare(b.nama_jenis || ''))
      );
      setSuccessMsg(`Jenis bahan "${cleanJenis}" (${hariInt} hari) berhasil disimpan ke database.`);
      setNewJenis('');
      setNewMasaSimpanHari('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteStandard = async (jenisId) => {
    if (!hasAdminToken) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/admin/jenis-bahan/${jenisId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menghapus jenis bahan.');
      setFoodStandards((prev) => prev.filter((row) => row.id_jenis_bahan !== jenisId));
      setSuccessMsg('Jenis bahan berhasil dihapus dari database.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAddAdminRecipe = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanNama = resepNama.trim();
    const cleanBahan = resepBahan.trim();
    const cleanLangkah = resepLangkah.trim();

    if (!cleanNama || !cleanBahan) {
      setErrorMsg('Nama resep dan bahan utama wajib diisi.');
      return;
    }

    if (!hasAdminToken) {
      setErrorMsg('Token admin diperlukan untuk menyimpan resep bawaan ke database.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/recipes`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          nama_resep: cleanNama,
          bahan: cleanBahan,
          langkah_pembuatan: cleanLangkah || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menambah resep bawaan.');
      if (data.data) {
        setAdminRecipes((prev) => [data.data, ...prev]);
      }
      setSuccessMsg(`Resep "${cleanNama}" berhasil ditambahkan!`);
      setResepNama('');
      setResepBahan('');
      setResepLangkah('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAdminRecipe = async (recipeId) => {
    if (!hasAdminToken) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/admin/recipes/${recipeId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menghapus resep bawaan.');
      setAdminRecipes((prev) => prev.filter((r) => r.id_recipe !== recipeId));
      setSuccessMsg('Resep bawaan berhasil dihapus.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAddWasteGuide = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanInstruksi = intruksiSampah.trim();
    if (!cleanInstruksi) {
      setErrorMsg('Instruksi pemilahan sampah wajib diisi.');
      return;
    }

    if (!hasAdminToken) {
      setErrorMsg('Login menggunakan akun admin database (username: admin) untuk menambah panduan sampah.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/waste-guides`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          jenis_sampah: jenisSampah,
          intruksi: cleanInstruksi,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menambah panduan sampah.');
      if (data.data) {
        setWasteGuides((prev) => [data.data, ...prev]);
      }
      setSuccessMsg(`Panduan sampah "${jenisSampah}" berhasil ditambahkan!`);
      setIntruksiSampah('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteWasteGuide = async (guideId) => {
    if (!hasAdminToken) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/waste-guides/${guideId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Gagal menghapus panduan sampah.');
      setWasteGuides((prev) => prev.filter((g) => g.id_waste_guide !== guideId));
      setSuccessMsg('Panduan sampah berhasil dihapus.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const sidebarItems = [
    { id: 'resep_bawaan', label: 'Resep bawaan' },
    { id: 'jenis_bahan', label: 'Jenis bahan' },
    { id: 'info_sampah', label: 'Info pemilahan sampah' },
    { id: 'data_pengguna', label: 'Data pengguna' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9F8] flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-100 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-[#2D7A53] rounded-xl flex items-center justify-center relative">
              <Leaf className="text-white" size={20} />
              <Check className="text-[#2D7A53] absolute" size={9} strokeWidth={3} />
            </div>
            <div>
              <span className="text-xl font-bold text-gray-900 block leading-none">Admin</span>
              <span className="text-[11px] text-gray-400">
                {hasAdminToken ? 'Terhubung Database' : 'Mode Lokal'}
              </span>
            </div>
          </div>

          <nav className="space-y-2.5">
            {sidebarItems.map((menu) => (
              <button
                key={menu.id}
                type="button"
                onClick={() => setActiveMenu(menu.id)}
                className={`w-full text-left px-4 py-2.5 rounded-full text-xs font-semibold transition-colors ${
                  activeMenu === menu.id
                    ? 'bg-[#2D7A53] text-white'
                    : 'bg-white border border-gray-200 text-gray-800 hover:bg-gray-50'
                }`}
              >
                {menu.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={onBackToUserApp}
          className="mt-8 flex items-center gap-2 text-xs font-semibold text-[#2D7A53] hover:underline"
        >
          <ArrowLeft size={15} /> Kembali ke Aplikasi User
        </button>
      </aside>

      <main className="flex-1 p-6 md:p-10">
        {errorMsg && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-100 text-xs text-red-600 font-medium"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-5 p-3.5 rounded-2xl bg-[#E8F3ED] border border-[#2D7A53]/20 text-xs text-[#2D7A53] font-semibold"
          >
            {successMsg}
          </div>
        )}

        {isLoading && (
          <div
            role="status"
            className="mb-5 p-3 rounded-2xl bg-gray-100 text-xs text-gray-700 font-semibold"
          >
            Memuat & menyinkronkan data ke server...
          </div>
        )}

        {activeMenu === 'jenis_bahan' && (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Master Jenis Bahan (FR-08)</h1>
              <p className="text-xs text-gray-500 mt-1">
                Acuan standar masa simpan otomatis di aplikasi pengguna dari database Supabase.
              </p>
            </div>

            <form
              onSubmit={handleAddStandard}
              className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <input
                type="text"
                value={newJenis}
                onChange={(e) => setNewJenis(e.target.value)}
                placeholder="Nama jenis bahan (misal: Ayam, Susu UHT)"
                className="px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <input
                type="number"
                min="0"
                value={newMasaSimpanHari}
                onChange={(e) => setNewMasaSimpanHari(e.target.value)}
                placeholder="Standar masa simpan (hari, misal: 7)"
                className="px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#2D7A53] hover:bg-[#246343] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5"
              >
                <Plus size={14} /> Tambah ke Database
              </button>
            </form>

            <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500">
                    <th className="py-4 px-6 font-medium">Nama Jenis Bahan</th>
                    <th className="py-4 px-6 font-medium">Standar Masa Simpan</th>
                    <th className="py-4 px-6 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {foodStandards.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-5 px-6 text-xs text-gray-500">
                        Belum ada data jenis bahan di database.
                      </td>
                    </tr>
                  ) : (
                    foodStandards.map((row) => (
                      <tr key={row.id_jenis_bahan} className="hover:bg-gray-50/60">
                        <td className="py-4 px-6 font-medium text-gray-900">{row.nama_jenis}</td>
                        <td className="py-4 px-6 text-gray-700">{row.masa_simpan_hari} hari</td>
                        <td className="py-4 px-6 text-xs font-semibold">
                          {hasAdminToken && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStandard(row.id_jenis_bahan)}
                              className="text-[#A93226] hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeMenu === 'resep_bawaan' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Kelola Resep Bawaan (UC-07)</h1>
              <p className="text-xs text-gray-500 mt-1">
                Resep bawaan otomatis muncul di halaman Resep seluruh pengguna.
              </p>
            </div>

            <form
              onSubmit={handleAddAdminRecipe}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-3"
            >
              <input
                type="text"
                value={resepNama}
                onChange={(e) => setResepNama(e.target.value)}
                placeholder="Nama resep bawaan"
                required
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <input
                type="text"
                value={resepBahan}
                onChange={(e) => setResepBahan(e.target.value)}
                placeholder="Bahan utama (pisahkan dengan koma, misal: telur, bayam)"
                required
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <textarea
                rows={3}
                value={resepLangkah}
                onChange={(e) => setResepLangkah(e.target.value)}
                placeholder="Langkah pembuatan (opsional)"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#2D7A53] hover:bg-[#246343] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
              >
                <Plus size={14} /> {isLoading ? 'Menyimpan...' : 'Simpan Resep Bawaan'}
              </button>
            </form>

            <div className="space-y-3">
              {adminRecipes.length === 0 ? (
                <div className="bg-white p-5 rounded-2xl text-xs text-gray-500 border border-gray-100">
                  Belum ada resep bawaan di database.
                </div>
              ) : (
                adminRecipes.map((r) => (
                  <div
                    key={r.id_recipe}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between gap-4"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{r.nama_resep}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Bahan: {r.bahan}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdminRecipe(r.id_recipe)}
                      className="text-red-600 hover:bg-red-50 p-2 rounded-lg"
                      title="Hapus Resep"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeMenu === 'info_sampah' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Info Pemilahan Sampah (UC-09)</h1>
              <p className="text-xs text-gray-500 mt-1">
                Panduan edukasi pengelolaan sampah dari database Supabase.
              </p>
            </div>

            <form
              onSubmit={handleAddWasteGuide}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-3"
            >
              <select
                value={jenisSampah}
                onChange={(e) => setJenisSampah(e.target.value)}
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              >
                <option value="Organik">Organik</option>
                <option value="Anorganik">Anorganik</option>
                <option value="B3 / Berbahaya">B3 / Berbahaya</option>
              </select>
              <textarea
                rows={2}
                value={intruksiSampah}
                onChange={(e) => setIntruksiSampah(e.target.value)}
                placeholder="Tulis instruksi pemilahan sampah..."
                required
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#2D7A53]"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#2D7A53] hover:bg-[#246343] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
              >
                <Plus size={14} /> {isLoading ? 'Menyimpan...' : 'Tambah Panduan Sampah'}
              </button>
            </form>

            <div className="space-y-3">
              {wasteGuides.length === 0 ? (
                <div className="bg-white p-5 rounded-2xl text-xs text-gray-500 border border-gray-100">
                  Belum ada data panduan sampah di database.
                </div>
              ) : (
                wasteGuides.map((g) => (
                  <div
                    key={g.id_waste_guide}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between gap-4"
                  >
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F3ED] text-[#2D7A53] text-[11px] font-semibold mb-1.5">
                        {g.jenis_sampah}
                      </span>
                      <p className="text-xs text-gray-700 leading-relaxed">{g.intruksi}</p>
                    </div>
                    {hasAdminToken && (
                      <button
                        type="button"
                        onClick={() => handleDeleteWasteGuide(g.id_waste_guide)}
                        className="text-red-600 hover:bg-red-50 p-2 rounded-lg"
                        title="Hapus Panduan"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeMenu === 'data_pengguna' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Data Pengguna Terdaftar (UC-10)</h1>
              <p className="text-xs text-gray-500 mt-1">
                Daftar akun pengguna aktif pada database Supabase.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500">
                    <th className="py-4 px-6 font-medium">Nama</th>
                    <th className="py-4 px-6 font-medium">Username</th>
                    <th className="py-4 px-6 font-medium">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {usersList.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-5 px-6 text-gray-500">
                        Belum ada data pengguna yang ditampilkan.
                      </td>
                    </tr>
                  ) : (
                    usersList.map((u) => (
                      <tr key={u.id_user} className="hover:bg-gray-50/60">
                        <td className="py-3.5 px-6 font-semibold text-gray-900">{u.nama}</td>
                        <td className="py-3.5 px-6 text-gray-600">@{u.username || '-'}</td>
                        <td className="py-3.5 px-6 text-gray-500">{u.email || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}