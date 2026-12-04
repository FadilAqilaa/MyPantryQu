from uuid import UUID
from sqlalchemy.orm import Session

from models import Admin, User
from schemas import RegisterRequest
from supabase_client import get_supabase_client


def register_user(db: Session, data: RegisterRequest):
    # 1. Memeriksa Admin utama
    admin = (
        db.query(Admin)
        .filter(Admin.username == "admin")
        .first()
    )

    if not admin:
        raise ValueError("Admin utama tidak ditemukan.")

    # 2. Memeriksa email duplikat di tabel profil
    existing_user = (
        db.query(User)
        .filter(User.email == data.email)
        .first()
    )

    if existing_user:
        raise ValueError("Email sudah terdaftar.")

    # 3. Membuat akun melalui Supabase Auth
    supabase = get_supabase_client()

    response = supabase.auth.sign_up({
        "email": data.email,
        "password": data.password,
        "options": {
            "data": {
                "nama": data.nama
            }
        }
    })

    auth_user = response.user

    if not auth_user:
        raise ValueError("Registrasi akun gagal.")

    # 4. Mengambil profil yang dibuat otomatis oleh trigger
    db_user = (
        db.query(User)
        .filter(User.id_user == UUID(str(auth_user.id)))
        .first()
    )

    if not db_user:
        raise RuntimeError(
            "Akun Auth berhasil dibuat, tetapi profil "
            "belum ditemukan di database."
        )

    return db_user
