
import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Membaca konfigurasi dari file .env
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Membuat koneksi database
engine = create_engine(
    DATABASE_URL,
    connect_args={"connect_timeout": 10}
)

# Membuat pengelola sesi database
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Dasar untuk membuat model tabel
Base = declarative_base()


# Mengelola sesi database untuk setiap request
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
