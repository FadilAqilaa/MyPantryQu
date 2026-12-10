from datetime import date
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from crud import (
    create_food_item,
    get_food_items,
    get_food_item,
    update_food_item,
    delete_food_item,
)
from schemas import FoodItemCreate

from auth_service import (
    register_user,
    authenticate_user,
    create_access_token,
    get_current_user,
)
from database import get_db, engine
from schemas import RegisterRequest, LoginRequest

ADMIN_ID_DEFAULT = "765e677d-9017-4734-bdd6-1c50bce6e6f5"

app = FastAPI(title="API PantryKu")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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
            detail="Username atau password salah."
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


@app.put("/users/me")
def update_my_profile(
    payload: dict,
    current_user=Depends(get_current_user),
):
    uid = _extract_user_id(current_user)
    clean_nama = (payload.get("nama") or "").strip()
    clean_username = (payload.get("username") or "").replace(" ", "").strip()

    if not clean_nama and not clean_username:
        raise HTTPException(status_code=400, detail="Nama atau username wajib diisi.")

    try:
        with engine.begin() as conn:
            if clean_username:
                dup = conn.execute(
                    text("""
                        SELECT 1
                        FROM public.users
                        WHERE username = :username
                          AND id_user <> CAST(:uid AS uuid)
                        LIMIT 1
                    """),
                    {"username": clean_username, "uid": uid},
                ).first()
                if dup:
                    raise HTTPException(
                        status_code=400,
                        detail="Username sudah digunakan akun lain.",
                    )

            row = conn.execute(
                text("""
                    UPDATE public.users
                    SET
                        nama = COALESCE(:nama, nama),
                        username = COALESCE(:username, username)
                    WHERE id_user = CAST(:uid AS uuid)
                    RETURNING id_user, nama, username
                """),
                {
                    "nama": clean_nama or None,
                    "username": clean_username or None,
                    "uid": uid,
                },
            ).mappings().first()

            if not row:
                raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

        return {
            "message": "Profil berhasil diperbarui.",
            "user": {
                "id": str(row["id_user"]),
                "nama": row["nama"],
                "username": row["username"],
            },
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal memperbarui profil di database: {exc}",
        )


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
                "tanggal_kadaluwarsa": f.tanggal_kadaluwarsa,
                "id_user": str(f.id_user),
                "id_location": str(f.id_location),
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
    }


@app.post("/food-items", status_code=201)
def tambah_makanan(
    payload: FoodItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    food_data = payload.model_copy(update={"id_user": current_user.id_user})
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

    food_data = payload.model_copy(update={"id_user": current_user.id_user})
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
        SELECT id_food_item, nama, jumlah, tanggal_kadaluwarsa, id_user, id_location, foto_url
        FROM public.food_items
        WHERE id_user = CAST(:id_user AS uuid)
        ORDER BY tanggal_kadaluwarsa ASC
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


# --- FR-06 & FR-07: Lihat dan tambah resep baru ---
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


# --- FR-05 & FR-09: Lihat dan tambah panduan pengelolaan limbah ---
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
def tambah_panduan_limbah(payload: WasteGuideCreate):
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
                        "id_admin": ADMIN_ID_DEFAULT,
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