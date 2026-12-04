from datetime import date
import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from auth_service import register_user
from database import get_db
from schemas import RegisterRequest

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL tidak ditemukan di file .env")

SQLALCHEMY_DATABASE_URL = DATABASE_URL.replace(
    "postgresql://", "postgresql+psycopg2://", 1
)
engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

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


class WasteGuideCreate(BaseModel):
    jenis_sampah: str
    intruksi: str
    id_admin: Optional[str] = ADMIN_ID_DEFAULT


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


# --- AUTH (Anggota 3 / Sherly) ---
@app.post("/auth/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    try:
        user = register_user(db, data)

        return {
            "message": "Registrasi berhasil. Silakan cek email untuk verifikasi.",
            "user": {
                "id_user": str(user.id_user),
                "nama": user.nama,
                "email": user.email,
            },
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat melakukan registrasi.",
        ) from error


# --- FR-03: Cek kedaluwarsa harian pada tabel food_items ---
@app.get("/cek-kedaluwarsa-harian")
def cek_kedaluwarsa_harian(
    id_user: Optional[str] = None,
    hari_ambang: int = Query(default=3, ge=0, le=30),
):
    hari_ini = date.today()
    query = """
        SELECT id_food_item, nama, jumlah, tanggal_kadaluwarsa, id_user, id_location
        FROM public.food_items
    """
    params = {}
    if id_user:
        query += " WHERE id_user = CAST(:id_user AS uuid)"
        params["id_user"] = id_user
    query += " ORDER BY tanggal_kadaluwarsa ASC"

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
    id_user: Optional[str] = None,
    hari_ambang: int = Query(default=3, ge=0, le=30),
):
    laporan = cek_kedaluwarsa_harian(id_user=id_user, hari_ambang=hari_ambang)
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
                text(
                    "SELECT id_recipe, nama_resep, bahan, id_user, id_admin FROM public.recipes"
                )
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
def daftar_resep():
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text(
                    "SELECT id_recipe, nama_resep, bahan, id_user, id_admin FROM public.recipes"
                )
            )
            .mappings()
            .all()
        )
    return {"total": len(rows), "data": [dict(r) for r in rows]}


@app.post("/recipes", status_code=201)
def tambah_resep(payload: RecipeCreate):
    try:
        with engine.begin() as conn:
            row = (
                conn.execute(
                    text("""
                        INSERT INTO public.recipes (nama_resep, bahan, id_user, id_admin)
                        VALUES (:nama_resep, :bahan, CAST(:id_user AS uuid), CAST(:id_admin AS uuid))
                        RETURNING id_recipe, nama_resep, bahan, id_user, id_admin
                    """),
                    {
                        "nama_resep": payload.nama_resep,
                        "bahan": payload.bahan,
                        "id_user": payload.id_user,
                        "id_admin": payload.id_admin or ADMIN_ID_DEFAULT,
                    },
                )
                .mappings()
                .first()
            )
        return {"status": "sukses", "data": dict(row)}
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Gagal menambah resep: {exc}"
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
                        "id_admin": payload.id_admin or ADMIN_ID_DEFAULT,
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