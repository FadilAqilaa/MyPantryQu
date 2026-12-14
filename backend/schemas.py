
from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, model_validator, Field

# Konfigurasi dasar untuk membaca data dari SQLAlchemy
class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

# 1. Schema Admin
class AdminCreate(BaseModel):
    nama: str
    username: str

class AdminResponse(BaseSchema):
    id_admin: UUID
    nama: str
    username: str

# 2. Schema User
class UserCreate(BaseModel):
    nama: str
    username: str
    id_admin: UUID

class UserResponse(BaseSchema):
    id_user: UUID | None = None
    nama: str
    username: str | None
    email: str | None
    id_admin: UUID

# 3. Schema Storage Location
class StorageLocationCreate(BaseModel):
    nama_lokasi: str
    jenis_tempat: str

class StorageLocationResponse(BaseSchema):
    id_location: UUID
    nama_lokasi: str
    jenis_tempat: str

# 4. Schema Food Item
class FoodItemCreate(BaseModel):
    nama: str
    jumlah: int
    tanggal_pembelian: date | None = None
    tanggal_kadaluwarsa: date
    id_user: UUID
    id_location: UUID
    id_jenis_bahan: UUID | None = None
    foto_url: str | None = None

class FoodItemResponse(BaseSchema):
    id_food_item: UUID
    nama: str
    jumlah: int
    tanggal_pembelian: date | None = None
    tanggal_kadaluwarsa: date
    id_user: UUID
    id_location: UUID
    id_jenis_bahan: UUID | None = None
    foto_url: str | None = None

# 5. Schema Recipe
class RecipeCreate(BaseModel):
    nama_resep: str
    bahan: str
    id_user: UUID | None = None
    id_admin: UUID | None = None
    langkah_pembuatan: str | None = None

    @model_validator(mode="after")
    def check_owner(self):
        if (self.id_user is None) == (self.id_admin is None):
            raise ValueError(
                "Resep harus dimiliki User atau Admin, salah satu saja."
            )
        return self

class RecipeResponse(BaseSchema):
    id_recipe: UUID
    nama_resep: str
    bahan: str
    id_user: UUID | None
    id_admin: UUID | None
    langkah_pembuatan: str | None = None

# 6. Schema Waste Guide
class WasteGuideCreate(BaseModel):
    jenis_sampah: str
    intruksi: str
    id_admin: UUID

class WasteGuideResponse(BaseSchema):
    id_waste_guide: UUID
    jenis_sampah: str
    intruksi: str
    id_admin: UUID

# 7. Schema Notification
class NotificationCreate(BaseModel):
    pesan: str
    tanggal: date
    status: str
    id_user: UUID

class NotificationResponse(BaseSchema):
    id_notification: UUID
    pesan: str
    tanggal: date
    status: str
    id_user: UUID

# Schema untuk registrasi akun
class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)
    
class LoginRequest(BaseModel):
    username: str
    password: str

# Schema Jenis Bahan
class JenisBahanCreate(BaseModel):
    nama_jenis: str = Field(min_length=2, max_length=100)
    kategori: str | None = Field(default=None, max_length=50)
    masa_simpan_hari: int = Field(gt=0, le=3650)


class JenisBahanResponse(BaseSchema):
    id_jenis_bahan: UUID
    nama_jenis: str
    kategori: str | None
    masa_simpan_hari: int
    id_admin: UUID