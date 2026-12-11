import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, text

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL belum diatur di environment atau file .env")

ADMIN_ID_DEFAULT = os.getenv(
    "ADMIN_ID_DEFAULT", "765e677d-9017-4734-bdd6-1c50bce6e6f5"
)

engine = create_engine(DATABASE_URL)

app = FastAPI()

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
    langkah_pembuatan: Optional[str] = None
    id_user: Optional[str] = None
    id_admin: Optional[str] = ADMIN_ID_DEFAULT


@app.get("/")
def root():
    return {"status": "Server PantryKu Aktif!"}


@app.get("/recipes")
def daftar_resep():
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text(
                    "SELECT id_recipe, nama_resep, bahan, langkah_pembuatan, id_user, id_admin FROM public.recipes"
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
                        INSERT INTO public.recipes (nama_resep, bahan, langkah_pembuatan, id_user, id_admin)
                        VALUES (:nama_resep, :bahan, :langkah_pembuatan, CAST(:id_user AS uuid), CAST(:id_admin AS uuid))
                        RETURNING id_recipe, nama_resep, bahan, langkah_pembuatan, id_user, id_admin
                    """),
                    {
                        "nama_resep": payload.nama_resep,
                        "bahan": payload.bahan,
                        "langkah_pembuatan": payload.langkah_pembuatan,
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


@app.get("/waste-guides")
def daftar_panduan_sampah():
    try:
        with engine.connect() as conn:
            rows = (
                conn.execute(
                    text(
                        "SELECT id_waste_guide, jenis_sampah, intruksi FROM public.waste_guides"
                    )
                )
                .mappings()
                .all()
            )
        return {"total": len(rows), "data": [dict(r) for r in rows]}
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Gagal memuat panduan sampah: {exc}"
        )