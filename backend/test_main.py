import os
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from main import app
from auth_service import get_current_user, get_current_admin

client = TestClient(app)

DUMMY_USER_ID = str(uuid4())
DUMMY_ADMIN_ID = "765e677d-9017-4734-bdd6-1c50bce6e6f5"


def override_current_user():
    return SimpleNamespace(
        id_user=DUMMY_USER_ID,
        nama="Tester PantryKu",
        username="tester_pantry",
    )


def override_current_admin():
    return SimpleNamespace(
        id_admin=DUMMY_ADMIN_ID,
        nama="Admin PantryKu",
        username="admin",
    )


@pytest.fixture(autouse=True)
def clear_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


# ==========================================
# 1. TEST KONEKSI SERVER & ENDPOINT PUBLIK
# ==========================================

def test_root_server_aktif():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"status": "Server PantryKu Aktif!"}


def test_get_storage_locations():
    response = client.get("/storage-locations")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert isinstance(body["data"], list)


def test_get_waste_guides_publik():
    response = client.get("/waste-guides")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert isinstance(body["data"], list)


def test_get_jenis_bahan_publik():
    response = client.get("/jenis-bahan")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert isinstance(body["data"], list)


# ==========================================
# 2. TEST KEAMANAN AUTENTIKASI (TANPA TOKEN)
# ==========================================

def test_akses_food_items_tanpa_token_ditolak():
    response = client.get("/food-items")
    assert response.status_code in (401, 403)


def test_akses_recipes_tanpa_token_ditolak():
    response = client.get("/recipes")
    assert response.status_code in (401, 403)


def test_akses_admin_tanpa_token_ditolak():
    response = client.get("/admin/users")
    assert response.status_code in (401, 403)


# ==========================================
# 3. TEST FITUR PENGGUNA TERAUTENTIKASI
# ==========================================

def test_cek_kedaluwarsa_harian_user():
    app.dependency_overrides[get_current_user] = override_current_user
    response = client.get("/cek-kedaluwarsa-harian")
    assert response.status_code == 200
    body = response.json()
    assert "tanggal_acuan" in body
    assert "data" in body


def test_rekomendasi_zona_kuning_user():
    app.dependency_overrides[get_current_user] = override_current_user
    response = client.get("/rekomendasi-zona-kuning")
    assert response.status_code == 200
    body = response.json()
    assert "bahan_zona_kuning" in body
    assert "total_resep" in body


def test_get_recipes_user():
    app.dependency_overrides[get_current_user] = override_current_user
    response = client.get("/recipes")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert isinstance(body["data"], list)


def test_validasi_update_profil_nama_kosong():
    app.dependency_overrides[get_current_user] = override_current_user
    response = client.put("/users/me", json={"nama": "   "})
    assert response.status_code == 400
    assert response.json()["detail"] == "Nama tidak boleh kosong."


# ==========================================
# 4. TEST ENDPOINT ADMIN (FR-08 & UC-10)
# ==========================================

def test_admin_daftar_jenis_bahan():
    app.dependency_overrides[get_current_admin] = override_current_admin
    response = client.get("/admin/jenis-bahan")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_admin_daftar_pengguna():
    app.dependency_overrides[get_current_admin] = override_current_admin
    response = client.get("/admin/users")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert isinstance(body["data"], list)


# ==========================================
# 5. TEST KEAMANAN CRON REMINDER HARIAN
# ==========================================

def test_cron_daily_reminders_secret_salah():
    os.environ["CRON_SECRET"] = "secret-test-123"
    response = client.get("/cron/daily-reminders?secret=salah")
    assert response.status_code == 401