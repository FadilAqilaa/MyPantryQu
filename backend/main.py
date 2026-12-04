
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import get_db
from schemas import RegisterRequest
from auth_service import register_user

app = FastAPI(title="API PantryKu")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def cek_server():
    return {"status": "Server PantryKu Aktif!"}


@app.post("/auth/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    try:
        user = register_user(db, data)

        return {
            "message": "Registrasi berhasil. Silakan cek email untuk verifikasi.",
            "user": {
                "id_user": str(user.id_user),
                "nama": user.nama,
                "email": user.email
            }
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat melakukan registrasi."
        ) from error
