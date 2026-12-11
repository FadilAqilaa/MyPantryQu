
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from models import Admin, User
from schemas import RegisterRequest
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_db

security = HTTPBearer()

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()


def register_user(db: Session, data: RegisterRequest):
    username = data.username.strip().lower()

    # 1. Memeriksa admin utama
    admin = (
        db.query(Admin)
        .filter(Admin.username == "admin")
        .first()
    )

    if not admin:
        raise ValueError("Admin utama tidak ditemukan.")

    # 2. Memeriksa username
    existing_user = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if existing_user:
        raise ValueError("Username sudah digunakan.")

    # 3. Membuat akun baru
    hashed_password = password_hash.hash(data.password)

    new_user = User(
        nama=username,
        username=username,
        password_hash=hashed_password,
        email=None,
        id_admin=admin.id_admin
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise ValueError("Username sudah digunakan.")

    return new_user


def authenticate_user(db: Session, username: str, password: str):
    username = username.strip().lower()

    # Cek akun admin
    if username == "admin":
        admin = db.query(Admin).filter(Admin.username == username).first()

        if admin and admin.password_hash:
            if password_hash.verify(password, admin.password_hash):
                return admin, "admin"

        return None, None

    # Cek akun pengguna biasa
    user = db.query(User).filter(User.username == username).first()

    if user and user.password_hash:
        if password_hash.verify(password, user.password_hash):
            return user, "user"

    return None, None

def create_access_token(account, role):
    if not JWT_SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY belum dikonfigurasi.")

    account_id = account.id_admin if role == "admin" else account.id_user

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(account_id),
        "username": account.username,
        "role": role,
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        account_id = payload.get("sub")
        role = payload.get("role")

        if not account_id or role not in ("admin", "user"):
            raise HTTPException(status_code=401, detail="Token tidak valid.")

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Token tidak valid atau sudah kedaluwarsa."
        )

    if role != "user":
        raise HTTPException(
            status_code=403,
            detail="Akses khusus pengguna biasa."
        )

    account = db.query(User).filter(
        User.id_user == account_id
    ).first()

    if not account:
        raise HTTPException(status_code=401, detail="Akun tidak ditemukan.")

    return account

def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        account_id = payload.get("sub")
        role = payload.get("role")

        if not account_id or role != "admin":
            raise HTTPException(
                status_code=403,
                detail="Akses khusus admin."
            )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Token tidak valid atau sudah kedaluwarsa."
        )

    admin = db.query(Admin).filter(
        Admin.id_admin == account_id
    ).first()

    if not admin:
        raise HTTPException(
            status_code=401,
            detail="Akun admin tidak ditemukan."
        )

    return admin