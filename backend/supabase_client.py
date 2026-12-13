
import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Membaca konfigurasi dari file .env
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_PUBLISHABLE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY")


# Membuat koneksi ke Supabase
def get_supabase_client() -> Client:
    if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:
        raise RuntimeError("Konfigurasi Supabase belum lengkap.")

    return create_client(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )
