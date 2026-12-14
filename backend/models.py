
from sqlalchemy import Column, String, Integer, Date, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from database import Base
import uuid


# 1. Model Admin
class Admin(Base):
    __tablename__ = "admins"

    id_admin = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama = Column(String(100), nullable=False)
    username = Column(String(50), nullable=False, unique=True)
    password_hash = Column(Text, nullable=True)


# 2. Model User
class User(Base):
    __tablename__ = "users"

    id_user = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama = Column(String(100), nullable=False)
    username = Column(String(50), nullable=True, unique=True)
    password_hash = Column(Text, nullable=True)
    email = Column(String(150), nullable=True)
    id_admin = Column(UUID(as_uuid=True), ForeignKey("admins.id_admin"), nullable=False)

# 3. Model Storage Location
class StorageLocation(Base):
    __tablename__ = "storage_locations"

    id_location = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama_lokasi = Column(String(100), nullable=False)
    jenis_tempat = Column(String(50), nullable=False)


# 4. Model Food Item
class FoodItem(Base):
    __tablename__ = "food_items"

    id_food_item = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama = Column(String(100), nullable=False)
    jumlah = Column(Integer, nullable=False)
    tanggal_pembelian = Column(Date, nullable=True)
    tanggal_kadaluwarsa = Column(Date, nullable=False)
    id_user = Column(UUID(as_uuid=True), ForeignKey("users.id_user"), nullable=False)
    id_location = Column(UUID(as_uuid=True), ForeignKey("storage_locations.id_location"), nullable=False)
    id_jenis_bahan = Column(
    UUID(as_uuid=True),
    ForeignKey("jenis_bahan.id_jenis_bahan"),
    nullable=True
)
    foto_url = Column(Text, nullable=True)


# 5. Model Recipe
class Recipe(Base):
    __tablename__ = "recipes"

    id_recipe = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nama_resep = Column(String(150), nullable=False)
    bahan = Column(Text, nullable=False)
    id_user = Column(UUID(as_uuid=True), ForeignKey("users.id_user"), nullable=True)
    id_admin = Column(UUID(as_uuid=True), ForeignKey("admins.id_admin"), nullable=True)
    langkah_pembuatan = Column(Text, nullable=True)


# 6. Model Waste Guide
class WasteGuide(Base):
    __tablename__ = "waste_guides"

    id_waste_guide = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    jenis_sampah = Column(String(50), nullable=False)
    intruksi = Column(Text, nullable=False)
    id_admin = Column(UUID(as_uuid=True), ForeignKey("admins.id_admin"), nullable=False)


# 7. Model Notification
class Notification(Base):
    __tablename__ = "notifications"

    id_notification = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pesan = Column(Text, nullable=False)
    tanggal = Column(Date, nullable=False)
    status = Column(String(30), nullable=False)
    id_user = Column(UUID(as_uuid=True), ForeignKey("users.id_user"), nullable=False)

# 8. Model Jenis Bahan
class JenisBahan(Base):
    __tablename__ = "jenis_bahan"

    id_jenis_bahan = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )
    nama_jenis = Column(String(100), nullable=False, unique=True)
    kategori = Column(String(50), nullable=True)
    masa_simpan_hari = Column(Integer, nullable=False)
    id_admin = Column(
        UUID(as_uuid=True),
        ForeignKey("admins.id_admin"),
        nullable=False
    )
