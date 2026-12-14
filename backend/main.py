import os
import json
<<<<<<< HEAD
from datetime import date, timedelta
=======
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
>>>>>>> ffcd160 (Add daily expiration reminder cron endpoint)
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session
<<<<<<< HEAD
=======

from push_service import send_push_notification, get_vapid_config
from models import Admin, Notification, FoodItem
>>>>>>> ffcd160 (Add daily expiration reminder cron endpoint)

from push_service import send_push_notification, get_vapid_config
from models import Admin, Notification, FoodItem
from crud import (
    create_food_item,
    get_food_items,
    get_food_item,
    update_food_item,
    delete_food_item,
    get_storage_locations,
    get_jenis_bahan,
    get_jenis_bahan_by_id,
    create_jenis_bahan,
    update_jenis_bahan,
    delete_jenis_bahan,
)
from schemas import (
    FoodItemCreate,
    RegisterRequest,
    LoginRequest,
    JenisBahanCreate,
)
from auth_service import (
    register_user,
    authenticate_user,
    create_access_token,
    get_current_user,
    get_current_admin,
)
from database import get_db, engine

ADMIN_ID_DEFAULT = "765e677d-9017-4734-bdd6-1c50bce6e6f5"

app = FastAPI(title="API PantryKu")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://my-pantry-qu.vercel.app",
    ],
    allow_origin_regex=r"https://my-pantry.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RecipeCreate(BaseModel):
    nama_resep: str
    bahan: str
    id_user: Optional[str] = None
    id_admin: Optional[str] = ADMIN_ID_DEFAULT
    langkah_pembuatan: Optional[str] = None


class WasteGuideCreate(BaseModel):
    jenis_sampah: str
    intruksi: str


class PushSubscriptionRequest(BaseModel):
    subscription: dict


class PushUnsubscribeRequest(BaseModel):
    endpoint: str


def _extract_user_id(current_user) -> str:
    if isinstance(current_user, dict):
        uid = current_user.get("id_user") or current_user.get("id")
    else:
        uid = getattr(current_user, "id_user", None) or getattr(current_user, "id", None)
    if not uid:
        raise HTTPException(status_code=401, detail="ID pengguna tidak ditemukan pada token.")
    return str(uid)


@app.get("/")
def cek_server():
    return {"status": "Server PantryKu Aktif!"}


@app.get("/cek-db")
def cek_koneksi_db():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "sukses", "message": "Terhubung ke database Supabase"}
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Gagal terhubung ke database: {exc}"
        )


# --- AUTH ---
@app.post("/auth/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    try:
        user = register_user(db, data)

        return {
            "message": "Registrasi berhasil.",
            "user": {
                "id_user": str(user.id_user),
                "nama": user.nama,
                "username": user.username,
            },
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat melakukan registrasi.",
        ) from error


@app.post("/auth/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    account, role = authenticate_user(db, data.username, data.password)

    if not account:
        raise HTTPException(
            status_code=401,
            detail="Username atau password salah.",
        )

    access_token = create_access_token(account, role)

    return {
        "message": "Login berhasil.",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(account.id_admin if role == "admin" else account.id_user),
            "nama": account.nama,
            "username": account.username,
            "role": role,
        },
    }


# ==========================================
# PROFIL DAN PREFERENSI PENGGUNA
# ==========================================

@app.get("/users/me")
def get_my_profile(
    current_user=Depends(get_current_user),
):
    """
    Mengambil profil dan preferensi pengguna
    berdasarkan akun yang sedang login.
    """

    uid = str(current_user.id_user)

    try:
        with engine.connect() as conn:
            row = conn.execute(
                text("""
                    SELECT
                        id_user,
                        nama,
                        username,
                        satuan_default,
                        lokasi_default,
                        notif_kedaluwarsa,
                        izin_perangkat
                    FROM public.users
                    WHERE id_user = CAST(:uid AS uuid)
                    LIMIT 1
                """),
                {"uid": uid},
            ).mappings().first()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Pengguna tidak ditemukan."
            )

        return {
            "message": "Profil berhasil diambil.",
            "user": {
                "id": str(row["id_user"]),
                "nama": row["nama"],
                "username": row["username"],
                "satuanDefault": row["satuan_default"] or "pcs",
                "lokasiDefault": row["lokasi_default"] or "Kulkas",
                "notifKedaluwarsa": row["notif_kedaluwarsa"],
                "izinPerangkat": row["izin_perangkat"],
            }
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Gagal mengambil data profil pengguna."
        )


@app.put("/users/me")
def update_my_profile(
    payload: dict,
    current_user=Depends(get_current_user),
):
    """
    Memperbarui nama, username, dan preferensi pengguna.
    Hanya data yang dikirim yang akan diperbarui.
    """

    uid = str(current_user.id_user)

    # --------------------------------------
    # VALIDASI NAMA
    # --------------------------------------

    clean_nama = None

    if "nama" in payload:
        clean_nama = (payload.get("nama") or "").strip()

        if not clean_nama:
            raise HTTPException(
                status_code=400,
                detail="Nama tidak boleh kosong."
            )

    # --------------------------------------
    # VALIDASI USERNAME
    # --------------------------------------

    clean_username = None

    if "username" in payload:
        clean_username = (
            (payload.get("username") or "")
            .replace(" ", "")
            .strip()
            .lower()
        )

        if len(clean_username) < 3:
            raise HTTPException(
                status_code=400,
                detail="Username minimal 3 karakter."
            )

    # --------------------------------------
    # VALIDASI SATUAN DEFAULT
    # --------------------------------------

    satuan_default = None

    if "satuanDefault" in payload:
        satuan_default = payload.get("satuanDefault")

        allowed_units = {
            "pcs",
            "ikat",
            "kg",
            "gram",
            "liter",
            "porsi",
        }

        if satuan_default not in allowed_units:
            raise HTTPException(
                status_code=400,
                detail="Satuan default tidak valid."
            )

    # --------------------------------------
    # VALIDASI LOKASI DEFAULT
    # --------------------------------------

    lokasi_default = None

    if "lokasiDefault" in payload:
        lokasi_default = payload.get("lokasiDefault")

        allowed_locations = {
            "Kulkas",
            "Freezer",
            "Rak dapur",
        }

        if lokasi_default not in allowed_locations:
            raise HTTPException(
                status_code=400,
                detail="Lokasi default tidak valid."
            )

    # --------------------------------------
    # VALIDASI PENGINGAT KEDALUWARSA
    # --------------------------------------

    notif_kedaluwarsa = None

    if "notifKedaluwarsa" in payload:
        notif_kedaluwarsa = payload.get("notifKedaluwarsa")

        if not isinstance(notif_kedaluwarsa, bool):
            raise HTTPException(
                status_code=400,
                detail="Pengaturan notifikasi harus true atau false."
            )

    # --------------------------------------
    # VALIDASI IZIN PERANGKAT
    # --------------------------------------

    izin_perangkat = None

    if "izinPerangkat" in payload:
        izin_perangkat = payload.get("izinPerangkat")

        if not isinstance(izin_perangkat, bool):
            raise HTTPException(
                status_code=400,
                detail="Izin perangkat harus true atau false."
            )

    # --------------------------------------
    # PASTIKAN ADA DATA YANG DIKIRIM
    # --------------------------------------

    allowed_fields = {
        "nama",
        "username",
        "satuanDefault",
        "lokasiDefault",
        "notifKedaluwarsa",
        "izinPerangkat",
    }

    if not any(key in payload for key in allowed_fields):
        raise HTTPException(
            status_code=400,
            detail="Tidak ada data yang perlu diperbarui."
        )

    # --------------------------------------
    # SIMPAN KE DATABASE SUPABASE
    # --------------------------------------

    try:
        with engine.begin() as conn:

            # Periksa username duplikat
            if clean_username is not None:

                duplicate = conn.execute(
                    text("""
                        SELECT 1
                        FROM public.users
                        WHERE LOWER(username) = :username
                        AND id_user <> CAST(:uid AS uuid)
                        LIMIT 1
                    """),
                    {
                        "username": clean_username,
                        "uid": uid,
                    },
                ).first()

                if duplicate:
                    raise HTTPException(
                        status_code=400,
                        detail="Username sudah digunakan."
                    )

            # Update hanya kolom yang dikirim
            row = conn.execute(
                text("""
                    UPDATE public.users
                    SET
                        nama = COALESCE(:nama, nama),
                        username = COALESCE(:username, username),

                        satuan_default = COALESCE(
                            :satuan_default,
                            satuan_default
                        ),

                        lokasi_default = COALESCE(
                            :lokasi_default,
                            lokasi_default
                        ),

                        notif_kedaluwarsa = COALESCE(
                            :notif_kedaluwarsa,
                            notif_kedaluwarsa
                        ),

                        izin_perangkat = COALESCE(
                            :izin_perangkat,
                            izin_perangkat
                        )

                    WHERE id_user = CAST(:uid AS uuid)

                    RETURNING
                        id_user,
                        nama,
                        username,
                        satuan_default,
                        lokasi_default,
                        notif_kedaluwarsa,
                        izin_perangkat
                """),
                {
                    "nama": clean_nama,
                    "username": clean_username,
                    "satuan_default": satuan_default,
                    "lokasi_default": lokasi_default,
                    "notif_kedaluwarsa": notif_kedaluwarsa,
                    "izin_perangkat": izin_perangkat,
                    "uid": uid,
                },
            ).mappings().first()

            if not row:
                raise HTTPException(
                    status_code=404,
                    detail="Pengguna tidak ditemukan."
                )

        return {
            "message": "Profil dan preferensi berhasil diperbarui.",
            "user": {
                "id": str(row["id_user"]),
                "nama": row["nama"],
                "username": row["username"],
                "satuanDefault": row["satuan_default"] or "pcs",
                "lokasiDefault": row["lokasi_default"] or "Kulkas",
                "notifKedaluwarsa": row["notif_kedaluwarsa"],
                "izinPerangkat": row["izin_perangkat"],
            }
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Gagal memperbarui profil dan preferensi pengguna."
        )


# --- LOKASI PENYIMPANAN ---
@app.get("/storage-locations")
def daftar_lokasi_penyimpanan(db: Session = Depends(get_db)):
    locations = get_storage_locations(db)
    return {
        "total": len(locations),
        "data": [
            {
                "id_location": str(loc.id_location),
                "nama_lokasi": loc.nama_lokasi,
                "jenis_tempat": loc.jenis_tempat,
            }
            for loc in locations
        ],
    }


# --- FR-01: CRUD Makanan ---

@app.get("/food-items")
def daftar_makanan(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    foods = get_food_items(db, current_user.id_user)

    return {
        "total": len(foods),
        "data": [
            {
                "id_food_item": str(f.id_food_item),
                "nama": f.nama,
                "jumlah": f.jumlah,
                "tanggal_pembelian": f.tanggal_pembelian,
                "tanggal_kadaluwarsa": f.tanggal_kadaluwarsa,
                "id_user": str(f.id_user),
                "id_location": str(f.id_location),
                "id_jenis_bahan": (
                    str(f.id_jenis_bahan) if f.id_jenis_bahan else None
                ),
                "foto_url": f.foto_url,
            }
            for f in foods
        ],
    }


@app.get("/food-items/{food_id}")
def detail_makanan(
    food_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    food = get_food_item(db, food_id, current_user.id_user)

    if not food:
        raise HTTPException(status_code=404, detail="Makanan tidak ditemukan.")

    return {
        "id_food_item": str(food.id_food_item),
        "nama": food.nama,
        "jumlah": food.jumlah,
        "tanggal_kadaluwarsa": food.tanggal_kadaluwarsa,
        "id_user": str(food.id_user),
        "id_location": str(food.id_location),
        "foto_url": food.foto_url,
    }


def hitung_tanggal_kadaluwarsa(db: Session, payload: FoodItemCreate):
    if payload.id_jenis_bahan:
        jenis = get_jenis_bahan_by_id(db, payload.id_jenis_bahan)

        if not jenis:
            raise HTTPException(
                status_code=404,
                detail="Jenis bahan tidak ditemukan."
            )

        if not payload.tanggal_pembelian:
            raise HTTPException(
                status_code=400,
                detail="Tanggal pembelian wajib diisi."
            )

        tanggal_kadaluwarsa = (
            payload.tanggal_pembelian
            + timedelta(days=jenis.masa_simpan_hari)
        )

        return payload.model_copy(
            update={"tanggal_kadaluwarsa": tanggal_kadaluwarsa}
        )

    return payload


@app.post("/food-items", status_code=201)
def tambah_makanan(
    payload: FoodItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    food_data = hitung_tanggal_kadaluwarsa(db, payload)

    food_data = food_data.model_copy(
        update={"id_user": current_user.id_user}
    )

    food = create_food_item(db, food_data)

    return {
        "message": "Makanan berhasil ditambahkan.",
        "id_food_item": str(food.id_food_item),
        "nama": food.nama,
    }


@app.put("/food-items/{food_id}")
def ubah_makanan(
    food_id: str,
    payload: FoodItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    food = get_food_item(db, food_id, current_user.id_user)

    if not food:
        raise HTTPException(status_code=404, detail="Makanan tidak ditemukan.")

    food_data = hitung_tanggal_kadaluwarsa(db, payload)

    food_data = food_data.model_copy(
        update={"id_user": current_user.id_user}
    )

    updated = update_food_item(db, food, food_data)

    return {
        "message": "Makanan berhasil diperbarui.",
        "nama": updated.nama,
    }


@app.delete("/food-items/{food_id}")
def hapus_makanan(
    food_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    food = get_food_item(db, food_id, current_user.id_user)

    if not food:
        raise HTTPException(status_code=404, detail="Makanan tidak ditemukan.")

    delete_food_item(db, food)

    return {"message": "Makanan berhasil dihapus."}


# --- FR-03: Cek kedaluwarsa harian pada tabel food_items ---
@app.get("/cek-kedaluwarsa-harian")
def cek_kedaluwarsa_harian(
    hari_ambang: int = Query(default=3, ge=0, le=30),
    current_user=Depends(get_current_user),
):
    hari_ini = date.today()

    query = """
        SELECT
            f.id_food_item,
            f.nama,
            f.jumlah,
            f.tanggal_kadaluwarsa,
            f.id_user,
            f.id_location,
            f.foto_url,
            sl.nama_lokasi
        FROM public.food_items f
        LEFT JOIN public.storage_locations sl ON sl.id_location = f.id_location
        WHERE f.id_user = CAST(:id_user AS uuid)
        ORDER BY f.tanggal_kadaluwarsa ASC
    """

    params = {"id_user": str(current_user.id_user)}

    with engine.connect() as conn:
        rows = conn.execute(text(query), params).mappings().all()

    hasil = []
    for r in rows:
        item = dict(r)
        tgl_exp = item.get("tanggal_kadaluwarsa")
        sisa_hari = (tgl_exp - hari_ini).days if tgl_exp else None

        if sisa_hari is None:
            status = "tanpa_tanggal"
        elif sisa_hari < 0:
            status = "kadaluwarsa"
        elif sisa_hari <= hari_ambang:
            status = "zona_kuning"
        else:
            status = "aman"

        item["sisa_hari"] = sisa_hari
        item["status_kedaluwarsa"] = status
        hasil.append(item)

    return {
        "tanggal_acuan": str(hari_ini),
        "hari_ambang": hari_ambang,
        "total": len(hasil),
        "data": hasil,
    }


# --- FR-04: Rekomendasi resep berdasarkan bahan "zona_kuning" ---
@app.get("/rekomendasi-zona-kuning")
def rekomendasi_zona_kuning(
    hari_ambang: int = Query(default=3, ge=0, le=30),
    current_user=Depends(get_current_user),
):
    laporan = cek_kedaluwarsa_harian(
        hari_ambang=hari_ambang,
        current_user=current_user,
    )

    bahan_kuning = [
        item["nama"].strip()
        for item in laporan["data"]
        if item["status_kedaluwarsa"] == "zona_kuning" and item.get("nama")
    ]

    if not bahan_kuning:
        return {
            "bahan_zona_kuning": [],
            "total_resep": 0,
            "data": [],
            "pesan": "Tidak ada bahan dalam zona kuning saat ini.",
        }

    with engine.connect() as conn:
        resep_rows = (
            conn.execute(
                text("""
                    SELECT id_recipe, nama_resep, bahan, id_user, id_admin, langkah_pembuatan
                    FROM public.recipes
                    WHERE id_user = CAST(:id_user AS uuid) OR id_user IS NULL
                """),
                {"id_user": str(current_user.id_user)},
            )
            .mappings()
            .all()
        )

    rekomendasi = []
    for r in resep_rows:
        resep_dict = dict(r)
        teks_bahan = (resep_dict.get("bahan") or "").lower()
        cocok = [b for b in bahan_kuning if b.lower() in teks_bahan]

        if cocok:
            resep_dict["bahan_cocok"] = cocok
            resep_dict["jumlah_cocok"] = len(cocok)
            rekomendasi.append(resep_dict)

    rekomendasi.sort(key=lambda x: x["jumlah_cocok"], reverse=True)

    return {
        "bahan_zona_kuning": bahan_kuning,
        "total_resep": len(rekomendasi),
        "data": rekomendasi,
    }


# --- FR-06 & FR-07: Lihat, tambah, dan hapus resep ---
@app.get("/recipes")
def daftar_resep(current_user=Depends(get_current_user)):
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text("""
                    SELECT id_recipe, nama_resep, bahan, id_user, id_admin, langkah_pembuatan
                    FROM public.recipes
                    WHERE id_user = CAST(:id_user AS uuid) OR id_user IS NULL
                """),
                {"id_user": str(current_user.id_user)},
            )
            .mappings()
            .all()
        )

    return {"total": len(rows), "data": [dict(r) for r in rows]}


@app.post("/recipes", status_code=201)
def tambah_resep(
    payload: RecipeCreate,
    current_user=Depends(get_current_user),
):
    try:
        with engine.begin() as conn:
            row = (
                conn.execute(
                    text("""
                        INSERT INTO public.recipes (nama_resep, bahan, id_user, id_admin, langkah_pembuatan)
                        VALUES (:nama_resep, :bahan, CAST(:id_user AS uuid), CAST(:id_admin AS uuid), :langkah_pembuatan)
                        RETURNING id_recipe, nama_resep, bahan, id_user, id_admin, langkah_pembuatan
                    """),
                    {
                        "nama_resep": payload.nama_resep,
                        "bahan": payload.bahan,
                        "id_user": str(current_user.id_user),
                        "id_admin": payload.id_admin or ADMIN_ID_DEFAULT,
                        "langkah_pembuatan": payload.langkah_pembuatan,
                    },
                )
                .mappings()
                .first()
            )

        return {"status": "sukses", "data": dict(row)}

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Gagal menambah resep: {exc}",
        )


@app.delete("/recipes/{recipe_id}")
def hapus_resep(
    recipe_id: str,
    current_user=Depends(get_current_user),
):
    with engine.begin() as conn:
        deleted = conn.execute(
            text("""
                DELETE FROM public.recipes
                WHERE id_recipe = CAST(:recipe_id AS uuid)
                  AND id_user = CAST(:id_user AS uuid)
                RETURNING id_recipe
            """),
            {"recipe_id": recipe_id, "id_user": str(current_user.id_user)},
        ).first()

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Resep tidak ditemukan atau bukan milik pengguna.",
        )

    return {"message": "Resep berhasil dihapus."}


# --- FR-05 & FR-09: Lihat dan kelola panduan pengelolaan limbah ---
@app.get("/waste-guides")
def daftar_panduan_limbah(jenis_sampah: Optional[str] = None):
    query = "SELECT id_waste_guide, jenis_sampah, intruksi, id_admin FROM public.waste_guides"
    params = {}
    if jenis_sampah:
        query += " WHERE jenis_sampah ILIKE :jenis_sampah"
        params["jenis_sampah"] = f"%{jenis_sampah}%"

    with engine.connect() as conn:
        rows = conn.execute(text(query), params).mappings().all()
    return {"total": len(rows), "data": [dict(r) for r in rows]}


@app.post("/waste-guides", status_code=201)
def tambah_panduan_limbah(
    payload: WasteGuideCreate,
    current_admin: Admin = Depends(get_current_admin),
):
    try:
        with engine.begin() as conn:
            row = (
                conn.execute(
                    text("""
                        INSERT INTO public.waste_guides (jenis_sampah, intruksi, id_admin)
                        VALUES (:jenis_sampah, :intruksi, CAST(:id_admin AS uuid))
                        RETURNING id_waste_guide, jenis_sampah, intruksi, id_admin
                    """),
                    {
                        "jenis_sampah": payload.jenis_sampah,
                        "intruksi": payload.intruksi,
                        "id_admin": str(current_admin.id_admin),
                    },
                )
                .mappings()
                .first()
            )
        return {"status": "sukses", "data": dict(row)}
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Gagal menambah panduan limbah: {exc}"
        )


@app.delete("/waste-guides/{guide_id}")
def hapus_panduan_limbah(
    guide_id: str,
    current_admin: Admin = Depends(get_current_admin),
):
    with engine.begin() as conn:
        deleted = conn.execute(
            text("""
                DELETE FROM public.waste_guides
                WHERE id_waste_guide = CAST(:guide_id AS uuid)
                RETURNING id_waste_guide
            """),
            {"guide_id": guide_id},
        ).first()

    if not deleted:
        raise HTTPException(status_code=404, detail="Panduan limbah tidak ditemukan.")

    return {"message": "Panduan limbah berhasil dihapus."}


# --- ADMIN ENDPOINTS (UC-07 & UC-10) ---
@app.get("/admin/recipes")
def daftar_resep_admin(current_admin: Admin = Depends(get_current_admin)):
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text("""
                    SELECT id_recipe, nama_resep, bahan, id_user, id_admin, langkah_pembuatan
                    FROM public.recipes
                    WHERE id_user IS NULL
                    ORDER BY nama_resep ASC
                """)
            )
            .mappings()
            .all()
        )
    return {"total": len(rows), "data": [dict(r) for r in rows]}


@app.post("/admin/recipes", status_code=201)
def tambah_resep_bawaan_admin(
    payload: RecipeCreate,
    current_admin: Admin = Depends(get_current_admin),
):
    try:
        with engine.begin() as conn:
            row = (
                conn.execute(
                    text("""
                        INSERT INTO public.recipes (nama_resep, bahan, id_user, id_admin, langkah_pembuatan)
                        VALUES (:nama_resep, :bahan, NULL, CAST(:id_admin AS uuid), :langkah_pembuatan)
                        RETURNING id_recipe, nama_resep, bahan, id_user, id_admin, langkah_pembuatan
                    """),
                    {
                        "nama_resep": payload.nama_resep,
                        "bahan": payload.bahan,
                        "id_admin": str(current_admin.id_admin),
                        "langkah_pembuatan": payload.langkah_pembuatan,
                    },
                )
                .mappings()
                .first()
            )
        return {"status": "sukses", "data": dict(row)}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Gagal menambah resep bawaan: {exc}")


@app.delete("/admin/recipes/{recipe_id}")
def hapus_resep_bawaan_admin(
    recipe_id: str,
    current_admin: Admin = Depends(get_current_admin),
):
    with engine.begin() as conn:
        deleted = conn.execute(
            text("""
                DELETE FROM public.recipes
                WHERE id_recipe = CAST(:recipe_id AS uuid)
                RETURNING id_recipe
            """),
            {"recipe_id": recipe_id},
        ).first()

    if not deleted:
        raise HTTPException(status_code=404, detail="Resep tidak ditemukan.")

    return {"message": "Resep bawaan berhasil dihapus."}


@app.get("/admin/users")
def daftar_pengguna_admin(current_admin: Admin = Depends(get_current_admin)):
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text("""
                    SELECT id_user, nama, username, email
                    FROM public.users
                    ORDER BY nama ASC
                """)
            )
            .mappings()
            .all()
        )
    return {"total": len(rows), "data": [dict(r) for r in rows]}


# ==========================================
# FR-08: MASTER JENIS BAHAN (ADMIN)
# ==========================================

@app.get("/admin/jenis-bahan")
def daftar_jenis_bahan(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return get_jenis_bahan(db)


@app.post("/admin/jenis-bahan", status_code=201)
def tambah_jenis_bahan(
    data: JenisBahanCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    try:
        return create_jenis_bahan(db, data, current_admin.id_admin)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Gagal menambahkan jenis bahan. Nama mungkin sudah digunakan."
        )


@app.put("/admin/jenis-bahan/{jenis_id}")
def ubah_jenis_bahan(
    jenis_id: str,
    data: JenisBahanCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    bahan = get_jenis_bahan_by_id(db, jenis_id)

    if not bahan:
        raise HTTPException(status_code=404, detail="Jenis bahan tidak ditemukan.")

    try:
        return update_jenis_bahan(db, bahan, data)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=400, detail="Gagal mengubah jenis bahan.")


@app.delete("/admin/jenis-bahan/{jenis_id}")
def hapus_jenis_bahan(
    jenis_id: str,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    bahan = get_jenis_bahan_by_id(db, jenis_id)

    if not bahan:
        raise HTTPException(status_code=404, detail="Jenis bahan tidak ditemukan.")

    delete_jenis_bahan(db, bahan)
    return {"message": "Jenis bahan berhasil dihapus."}


# ==========================================
# NOTIFIKASI IN-APP
# ==========================================

@app.get("/notifications")
def daftar_notifikasi(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    uid = current_user.id_user
    hari_ini = date.today()

    # Periksa preferensi notifikasi pengguna
    notif_enabled = db.execute(
        text("""
            SELECT notif_kedaluwarsa
            FROM public.users
            WHERE id_user = CAST(:uid AS uuid)
        """),
        {"uid": str(uid)}
    ).scalar()

    # Buat notifikasi otomatis jika fitur aktif
    if notif_enabled:
        foods = (
            db.query(FoodItem)
            .filter(FoodItem.id_user == uid)
            .all()
        )

        for food in foods:
            sisa_hari = (
                food.tanggal_kadaluwarsa - hari_ini
            ).days

            pesan = None

            if 1 <= sisa_hari <= 3:
                pesan = (
                    f"Bahan {food.nama} akan kedaluwarsa "
                    f"pada {food.tanggal_kadaluwarsa} ({sisa_hari} hari lagi)."
                )

            elif sisa_hari <= 0:
                pesan = (
                    f"Bahan {food.nama} sudah kedaluwarsa "
                    f"pada {food.tanggal_kadaluwarsa}."
                )

            if pesan:
                # Cegah notifikasi yang sama dibuat berulang
                existing = (
                    db.query(Notification)
                    .filter(
                        Notification.id_user == uid,
                        Notification.pesan == pesan
                    )
                    .first()
                )

                if not existing:
                    notification = Notification(
                        pesan=pesan,
                        tanggal=hari_ini,
                        status="belum_dibaca",
                        id_user=uid
                    )

                    db.add(notification)

        db.commit()

    # Ambil seluruh notifikasi milik pengguna
    notifications = (
        db.query(Notification)
        .filter(Notification.id_user == uid)
        .order_by(Notification.tanggal.desc())
        .all()
    )

    data = [
        {
            "id_notification": str(n.id_notification),
            "pesan": n.pesan,
            "tanggal": str(n.tanggal),
            "status": n.status
        }
        for n in notifications
    ]

    return {
        "total": len(data),
        "belum_dibaca": sum(
            1 for n in data
            if n["status"] == "belum_dibaca"
        ),
        "data": data
    }


@app.put("/notifications/{notification_id}/read")
def baca_notifikasi(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.id_notification == notification_id,
            Notification.id_user == current_user.id_user
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notifikasi tidak ditemukan."
        )

    notification.status = "dibaca"

    db.commit()

    return {
        "message": "Notifikasi berhasil ditandai sudah dibaca."
    }


@app.put("/notifications/read-all")
def baca_semua_notifikasi(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    db.query(Notification).filter(
        Notification.id_user == current_user.id_user,
        Notification.status == "belum_dibaca"
    ).update(
        {"status": "dibaca"},
        synchronize_session=False
    )

    db.commit()

    return {
        "message": "Semua notifikasi berhasil dibaca."
    }


# ==========================================
# WEB PUSH NOTIFICATION - MYPANTRYQU
# ==========================================

@app.get("/push/public-key")
def get_push_public_key():
    public_key, _, _ = get_vapid_config()
    if not public_key:
        raise HTTPException(
            status_code=500,
            detail="VAPID Public Key belum dikonfigurasi."
        )

    return {
        "publicKey": public_key
    }


@app.post("/push/subscribe")
def subscribe_push(
    payload: PushSubscriptionRequest,
    current_user=Depends(get_current_user),
):
    subscription = payload.subscription

    endpoint = subscription.get("endpoint")
    keys = subscription.get("keys", {})

    if not endpoint or not keys.get("p256dh") or not keys.get("auth"):
        raise HTTPException(
            status_code=400,
            detail="Data push subscription tidak lengkap."
        )

    try:
        with engine.begin() as conn:
            conn.execute(
                text("""
                    INSERT INTO public.push_subscriptions
                    (
                        id_user,
                        endpoint,
                        subscription,
                        created_at,
                        updated_at
                    )
                    VALUES
                    (
                        CAST(:uid AS uuid),
                        :endpoint,
                        CAST(:subscription AS jsonb),
                        NOW(),
                        NOW()
                    )
                    ON CONFLICT (endpoint)
                    DO UPDATE SET
                        id_user = EXCLUDED.id_user,
                        subscription = EXCLUDED.subscription,
                        updated_at = NOW()
                """),
                {
                    "uid": str(current_user.id_user),
                    "endpoint": endpoint,
                    "subscription": json.dumps(subscription),
                },
            )

        return {
            "success": True,
            "message": "Perangkat berhasil didaftarkan untuk push notification."
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Gagal menyimpan push subscription."
        ) from error


@app.delete("/push/unsubscribe")
def unsubscribe_push(
    payload: PushUnsubscribeRequest,
    current_user=Depends(get_current_user),
):
    with engine.begin() as conn:
        result = conn.execute(
            text("""
                DELETE FROM public.push_subscriptions
                WHERE endpoint = :endpoint
                  AND id_user = CAST(:uid AS uuid)
                RETURNING id
            """),
            {
                "endpoint": payload.endpoint,
                "uid": str(current_user.id_user),
            },
        ).first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Subscription perangkat tidak ditemukan."
        )

    return {
        "success": True,
        "message": "Push notification berhasil dinonaktifkan."
    }


@app.post("/push/test")
def test_push_notification(
    current_user=Depends(get_current_user),
):
    with engine.connect() as conn:
        rows = conn.execute(
            text("""
                SELECT id, endpoint, subscription
                FROM public.push_subscriptions
                WHERE id_user = CAST(:uid AS uuid)
            """),
            {
                "uid": str(current_user.id_user)
            },
        ).mappings().all()

    if not rows:
        raise HTTPException(
            status_code=404,
            detail="Belum ada perangkat yang terdaftar."
        )
# ==========================================
# CRON JOB: PENGINGAT KEDALUWARSA HARIAN
# ==========================================

@app.api_route("/cron/daily-reminders", methods=["GET", "POST"])
def send_daily_reminders(
    x_cron_secret: Optional[str] = Header(default=None),
    secret: Optional[str] = Query(default=None),
):
    expected_secret = os.getenv("CRON_SECRET", "").strip()
    provided_secret = (x_cron_secret or secret or "").strip()

    if not expected_secret or provided_secret != expected_secret:
        raise HTTPException(
            status_code=401,
            detail="Unauthorized: CRON_SECRET tidak valid.",
        )

    # Gunakan zona waktu WIB agar tanggal akurat meski server Render memakai UTC
    hari_ini = datetime.now(ZoneInfo("Asia/Jakarta")).date()

    with engine.connect() as conn:
        # Ambil semua bahan yang akan kedaluwarsa (1-3 hari) atau sudah kedaluwarsa
        # hanya untuk user yang mengaktifkan pengingat
        food_rows = conn.execute(
            text("""
                SELECT
                    f.id_food_item,
                    f.nama,
                    f.tanggal_kadaluwarsa,
                    f.id_user
                FROM public.food_items f
                JOIN public.users u ON u.id_user = f.id_user
                WHERE COALESCE(u.notif_kedaluwarsa, TRUE) = TRUE
                  AND f.tanggal_kadaluwarsa IS NOT NULL
                  AND f.tanggal_kadaluwarsa <= :batas_kuning
                ORDER BY f.tanggal_kadaluwarsa ASC
            """),
            {"batas_kuning": hari_ini + timedelta(days=3)},
        ).mappings().all()

    if not food_rows:
        return {
            "success": True,
            "tanggal_wib": str(hari_ini),
            "message": "Tidak ada bahan mendekati kedaluwarsa hari ini.",
            "notifikasi_baru": 0,
            "push_terkirim": 0,
        }

    # Kelompokkan pesan berdasarkan id_user
    user_alerts = {}
    for row in food_rows:
        uid = str(row["id_user"])
        sisa_hari = (row["tanggal_kadaluwarsa"] - hari_ini).days

        if 1 <= sisa_hari <= 3:
            pesan = (
                f"Bahan {row['nama']} akan kedaluwarsa "
                f"pada {row['tanggal_kadaluwarsa']} ({sisa_hari} hari lagi)."
            )
        else:
            pesan = (
                f"Bahan {row['nama']} sudah kedaluwarsa "
                f"pada {row['tanggal_kadaluwarsa']}."
            )

        user_alerts.setdefault(uid, []).append(pesan)

    new_inapp_count = 0
    push_sent_count = 0
    expired_endpoints = []

    with engine.begin() as conn:
        for uid, pesan_list in user_alerts.items():
            pesan_baru_user = []

            for pesan in pesan_list:
                # Cek agar tidak mengirim notifikasi ganda di hari yang sama
                already_sent = conn.execute(
                    text("""
                        SELECT 1
                        FROM public.notifications
                        WHERE id_user = CAST(:uid AS uuid)
                          AND pesan = :pesan
                          AND tanggal = :tanggal
                        LIMIT 1
                    """),
                    {
                        "uid": uid,
                        "pesan": pesan,
                        "tanggal": hari_ini,
                    },
                ).first()

                if not already_sent:
                    conn.execute(
                        text("""
                            INSERT INTO public.notifications (pesan, tanggal, status, id_user)
                            VALUES (:pesan, :tanggal, 'belum_dibaca', CAST(:uid AS uuid))
                        """),
                        {
                            "pesan": pesan,
                            "tanggal": hari_ini,
                            "uid": uid,
                        },
                    )
                    new_inapp_count += 1
                    pesan_baru_user.append(pesan)

            # Jika ada peringatan baru hari ini, kirimkan Web Push ke semua perangkat user
            if pesan_baru_user:
                subs = conn.execute(
                    text("""
                        SELECT endpoint, subscription
                        FROM public.push_subscriptions
                        WHERE id_user = CAST(:uid AS uuid)
                    """),
                    {"uid": uid},
                ).mappings().all()

                if subs:
                    if len(pesan_baru_user) == 1:
                        push_title = "Pengingat Dapur MyPantryQu ⏰"
                        push_body = pesan_baru_user[0]
                    else:
                        push_title = f"{len(pesan_baru_user)} Bahan Perlu Diperhatikan! ⏰"
                        push_body = f"{pesan_baru_user[0]} (+{len(pesan_baru_user) - 1} bahan lainnya)"

                    for sub in subs:
                        res = send_push_notification(
                            subscription=sub["subscription"],
                            title=push_title,
                            body=push_body,
                            url="/",
                            tag=f"daily-reminder-{hari_ini}",
                        )
                        if res.get("success"):
                            push_sent_count += 1
                        elif res.get("expired"):
                            expired_endpoints.append(sub["endpoint"])

        # Bersihkan subscription perangkat yang sudah tidak aktif
        if expired_endpoints:
            conn.execute(
                text("""
                    DELETE FROM public.push_subscriptions
                    WHERE endpoint = ANY(:endpoints)
                """),
                {"endpoints": list(set(expired_endpoints))},
            )

    return {
        "success": True,
        "tanggal_wib": str(hari_ini),
        "notifikasi_baru": new_inapp_count,
        "push_terkirim": push_sent_count,
        "subscription_kedaluwarsa_dihapus": len(set(expired_endpoints)),
    }

    success_count = 0
    failed_count = 0
    expired_endpoints = []
    device_results = []

    for index, row in enumerate(rows, start=1):
        result = send_push_notification(
            subscription=row["subscription"],
            title="MyPantryQu berhasil terhubung! 🎉",
            body="Push notification MyPantryQu sudah berhasil diuji.",
            url="/",
            tag="mypantryqu-test",
        )

        if result.get("success"):
            success_count += 1

            device_results.append({
                "perangkat": index,
                "success": True,
                "status_code": result.get("status_code"),
                "message": "Notifikasi berhasil dikirim."
            })

        else:
            failed_count += 1

            if result.get("expired"):
                expired_endpoints.append(row["endpoint"])

            error_message = str(
                result.get("error", "Penyebab kegagalan tidak diketahui.")
            )

            # Jangan tampilkan URL subscription ke pengguna.
            error_message = error_message.replace(
                row["endpoint"],
                "[endpoint disembunyikan]"
            )

            device_results.append({
                "perangkat": index,
                "success": False,
                "status_code": result.get("status_code"),
                "expired": result.get("expired", False),
                "error": error_message
            })

    # Hapus hanya subscription yang sudah kedaluwarsa
    if expired_endpoints:
        with engine.begin() as conn:
            conn.execute(
                text("""
                    DELETE FROM public.push_subscriptions
                    WHERE id_user = CAST(:uid AS uuid)
                      AND endpoint = ANY(:endpoints)
                """),
                {
                    "uid": str(current_user.id_user),
                    "endpoints": expired_endpoints,
                },
            )

    return {
        "success": success_count > 0,
        "total_perangkat": len(rows),
        "berhasil": success_count,
        "gagal": failed_count,
        "detail_perangkat": device_results,
        "message": (
            "Push notification berhasil dikirim."
            if success_count > 0
            else "Push notification gagal dikirim ke seluruh perangkat."
        ),
    }