from sqlalchemy.orm import Session
from models import FoodItem
from schemas import FoodItemCreate
from models import Recipe
from schemas import RecipeCreate
from models import WasteGuide
from schemas import WasteGuideCreate
from models import Notification
from schemas import NotificationCreate
from models import Admin
from schemas import AdminCreate
from models import User
from schemas import UserCreate
from models import StorageLocation
from schemas import StorageLocationCreate
from models import JenisBahan
from schemas import JenisBahanCreate


# CREATE - Menambahkan data makanan
def create_food_item(db: Session, food: FoodItemCreate):
    db_food = FoodItem(**food.model_dump())

    db.add(db_food)
    db.commit()
    db.refresh(db_food)

    return db_food


# READ - Menampilkan semua inventory milik user
def get_food_items(db: Session, user_id):
    return (
        db.query(FoodItem)
        .filter(FoodItem.id_user == user_id)
        .all()
    )


# READ - Menampilkan satu data makanan berdasarkan ID
def get_food_item(db: Session, food_id, user_id):
    return (
        db.query(FoodItem)
        .filter(
            FoodItem.id_food_item == food_id,
            FoodItem.id_user == user_id
        )
        .first()
    )


# UPDATE - Mengubah data makanan
def update_food_item(db: Session, db_food: FoodItem, food: FoodItemCreate):
    for key, value in food.model_dump().items():
        setattr(db_food, key, value)

    db.commit()
    db.refresh(db_food)

    return db_food


# DELETE - Menghapus data makanan
def delete_food_item(db: Session, db_food: FoodItem):
    db.delete(db_food)
    db.commit()

    return True


# CREATE - Menambahkan lokasi penyimpanan
def create_storage_location(db: Session, location: StorageLocationCreate):
    db_location = StorageLocation(**location.model_dump())

    db.add(db_location)
    db.commit()
    db.refresh(db_location)

    return db_location


# READ - Menampilkan semua lokasi penyimpanan
def get_storage_locations(db: Session):
    return db.query(StorageLocation).all()


# READ - Menampilkan satu lokasi berdasarkan ID
def get_storage_location(db: Session, location_id):
    return (
        db.query(StorageLocation)
        .filter(StorageLocation.id_location == location_id)
        .first()
    )


# UPDATE - Mengubah lokasi penyimpanan
def update_storage_location(
    db: Session,
    db_location: StorageLocation,
    location: StorageLocationCreate
):
    for key, value in location.model_dump().items():
        setattr(db_location, key, value)

    db.commit()
    db.refresh(db_location)

    return db_location


# DELETE - Menghapus lokasi penyimpanan
def delete_storage_location(db: Session, db_location: StorageLocation):
    db.delete(db_location)
    db.commit()

    return True


# CREATE - Menambahkan resep
def create_recipe(db: Session, recipe: RecipeCreate):
    db_recipe = Recipe(**recipe.model_dump())

    db.add(db_recipe)
    db.commit()
    db.refresh(db_recipe)

    return db_recipe


# READ - Menampilkan semua resep
def get_recipes(db: Session):
    return db.query(Recipe).all()


# READ - Menampilkan resep berdasarkan ID
def get_recipe(db: Session, recipe_id):
    return (
        db.query(Recipe)
        .filter(Recipe.id_recipe == recipe_id)
        .first()
    )


# UPDATE - Mengubah resep
def update_recipe(db: Session, db_recipe: Recipe, recipe: RecipeCreate):
    for key, value in recipe.model_dump().items():
        setattr(db_recipe, key, value)

    db.commit()
    db.refresh(db_recipe)

    return db_recipe


# DELETE - Menghapus resep
def delete_recipe(db: Session, db_recipe: Recipe):
    db.delete(db_recipe)
    db.commit()

    return True


# CREATE - Menambahkan panduan sampah
def create_waste_guide(db: Session, guide: WasteGuideCreate):
    db_guide = WasteGuide(**guide.model_dump())

    db.add(db_guide)
    db.commit()
    db.refresh(db_guide)

    return db_guide


# READ - Menampilkan semua panduan sampah
def get_waste_guides(db: Session):
    return db.query(WasteGuide).all()


# READ - Menampilkan panduan berdasarkan ID
def get_waste_guide(db: Session, guide_id):
    return (
        db.query(WasteGuide)
        .filter(WasteGuide.id_waste_guide == guide_id)
        .first()
    )


# UPDATE - Mengubah panduan sampah
def update_waste_guide(db: Session, db_guide: WasteGuide, guide: WasteGuideCreate):
    for key, value in guide.model_dump().items():
        setattr(db_guide, key, value)

    db.commit()
    db.refresh(db_guide)

    return db_guide


# DELETE - Menghapus panduan sampah
def delete_waste_guide(db: Session, db_guide: WasteGuide):
    db.delete(db_guide)
    db.commit()

    return True


# CREATE - Menambahkan notifikasi
def create_notification(db: Session, notification: NotificationCreate):
    db_notification = Notification(**notification.model_dump())

    db.add(db_notification)
    db.commit()
    db.refresh(db_notification)

    return db_notification


# READ - Menampilkan semua notifikasi milik user
def get_notifications(db: Session, user_id):
    return (
        db.query(Notification)
        .filter(Notification.id_user == user_id)
        .all()
    )


# READ - Menampilkan satu notifikasi berdasarkan ID
def get_notification(db: Session, notification_id, user_id):
    return (
        db.query(Notification)
        .filter(
            Notification.id_notification == notification_id,
            Notification.id_user == user_id
        )
        .first()
    )


# UPDATE - Mengubah notifikasi
def update_notification(
    db: Session,
    db_notification: Notification,
    notification: NotificationCreate
):
    for key, value in notification.model_dump().items():
        setattr(db_notification, key, value)

    db.commit()
    db.refresh(db_notification)

    return db_notification


# DELETE - Menghapus notifikasi
def delete_notification(db: Session, db_notification: Notification):
    db.delete(db_notification)
    db.commit()

    return True


# CREATE - Menambahkan admin
def create_admin(db: Session, admin: AdminCreate):
    db_admin = Admin(**admin.model_dump())

    db.add(db_admin)
    db.commit()
    db.refresh(db_admin)

    return db_admin


# READ - Menampilkan semua admin
def get_admins(db: Session):
    return db.query(Admin).all()


# READ - Menampilkan admin berdasarkan ID
def get_admin(db: Session, admin_id):
    return (
        db.query(Admin)
        .filter(Admin.id_admin == admin_id)
        .first()
    )


# UPDATE - Mengubah data admin
def update_admin(db: Session, db_admin: Admin, admin: AdminCreate):
    for key, value in admin.model_dump().items():
        setattr(db_admin, key, value)

    db.commit()
    db.refresh(db_admin)

    return db_admin


# DELETE - Menghapus admin
def delete_admin(db: Session, db_admin: Admin):
    db.delete(db_admin)
    db.commit()

    return True


# CREATE - Menambahkan user
def create_user(db: Session, user: UserCreate):
    db_user = User(**user.model_dump())

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user


# READ - Menampilkan semua user
def get_users(db: Session):
    return db.query(User).all()


# READ - Menampilkan user berdasarkan ID
def get_user(db: Session, user_id):
    return (
        db.query(User)
        .filter(User.id_user == user_id)
        .first()
    )


# UPDATE - Mengubah data user
def update_user(db: Session, db_user: User, user: UserCreate):
    for key, value in user.model_dump().items():
        setattr(db_user, key, value)

    db.commit()
    db.refresh(db_user)

    return db_user


# DELETE - Menghapus user
def delete_user(db: Session, db_user: User):
    db.delete(db_user)
    db.commit()

    return True


# CRUD - Master Jenis Bahan
def get_jenis_bahan(db: Session):
    return db.query(JenisBahan).order_by(JenisBahan.nama_jenis.asc()).all()


def get_jenis_bahan_by_id(db: Session, jenis_id):
    return db.query(JenisBahan).filter(
        JenisBahan.id_jenis_bahan == jenis_id
    ).first()


def create_jenis_bahan(db: Session, data: JenisBahanCreate, admin_id):
    bahan = JenisBahan(
        **data.model_dump(),
        id_admin=admin_id
    )
    db.add(bahan)
    db.commit()
    db.refresh(bahan)
    return bahan


def update_jenis_bahan(db: Session, bahan: JenisBahan, data: JenisBahanCreate):
    for key, value in data.model_dump().items():
        setattr(bahan, key, value)

    db.commit()
    db.refresh(bahan)
    return bahan


def delete_jenis_bahan(db: Session, bahan: JenisBahan):
    db.delete(bahan)
    db.commit()
    return True


# UPDATE - Menandai satu notifikasi sudah dibaca
def mark_notification_as_read(
    db: Session,
    db_notification: Notification
):
    db_notification.status = "dibaca"

    db.commit()
    db.refresh(db_notification)

    return db_notification


# UPDATE - Menandai seluruh notifikasi milik user
def mark_all_notifications_as_read(
    db: Session,
    user_id
):
    db.query(Notification).filter(
        Notification.id_user == user_id,
        Notification.status == "belum_dibaca"
    ).update(
        {"status": "dibaca"},
        synchronize_session=False
    )

    db.commit()

    return True