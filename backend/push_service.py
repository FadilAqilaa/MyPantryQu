
import os
import json
import base64

from dotenv import load_dotenv
from pywebpush import webpush, WebPushException
from py_vapid import Vapid
from cryptography.hazmat.primitives.serialization import (
    load_pem_private_key,
)

load_dotenv()


def get_vapid_config():
    public_key = os.getenv("VAPID_PUBLIC_KEY", "").strip()
    private_key = os.getenv("VAPID_PRIVATE_KEY", "").strip()
    subject = os.getenv("VAPID_SUBJECT", "").strip()

    # Mendukung ENV yang menyimpan newline sebagai karakter \n
    private_key = private_key.replace("\\n", "\n")

    # Menghapus tanda kutip jika tidak sengaja ikut tersimpan
    private_key = private_key.strip('"').strip("'").strip()

    return public_key, private_key, subject


def validate_vapid_config():
    public_key, private_key, subject = get_vapid_config()

    missing = []

    if not public_key:
        missing.append("VAPID_PUBLIC_KEY")

    if not private_key:
        missing.append("VAPID_PRIVATE_KEY")

    if not subject:
        missing.append("VAPID_SUBJECT")

    if missing:
        raise RuntimeError(
            "Konfigurasi VAPID belum lengkap: "
            + ", ".join(missing)
        )

    try:
        # Membaca Private Key PEM
        key = load_pem_private_key(
            private_key.encode("utf-8"),
            password=None,
        )

        # Memastikan menggunakan kurva P-256
        from cryptography.hazmat.primitives.asymmetric import ec

        if not isinstance(key, ec.EllipticCurvePrivateKey):
            raise ValueError("Private Key bukan EC Private Key.")

        if not isinstance(key.curve, ec.SECP256R1):
            raise ValueError("Private Key harus menggunakan kurva P-256.")

        # Menghasilkan Public Key dari Private Key
        numbers = key.public_key().public_numbers()

        raw_public = (
            b"\x04"
            + numbers.x.to_bytes(32, "big")
            + numbers.y.to_bytes(32, "big")
        )

        derived_public = base64.urlsafe_b64encode(
            raw_public
        ).rstrip(b"=").decode("ascii")

        # Memastikan Public Key cocok
        if derived_public != public_key:
            raise ValueError(
                "VAPID_PUBLIC_KEY tidak cocok dengan VAPID_PRIVATE_KEY."
            )

    except Exception as error:
        raise RuntimeError(
            f"Validasi VAPID gagal: {type(error).__name__}: {error}"
        ) from error

    return public_key, private_key, subject


def send_push_notification(
    subscription,
    title,
    body,
    url="/",
    tag=None,
):
    """
    Mengirim satu Web Push ke perangkat pengguna.
    """

    try:
        public_key, private_key, subject = validate_vapid_config()

        vapid_client = Vapid.from_pem(private_key.encode("utf-8"))

        payload = {
            "title": title,
            "body": body,
            "url": url,
            "tag": tag or "mypantryqu-notification",
        }

        response = webpush(
            subscription_info=subscription,
            data=json.dumps(payload),
            vapid_private_key=vapid_client,
            vapid_claims={
                "sub": subject,
            },
            ttl=60 * 60,
        )

        return {
            "success": True,
            "status_code": getattr(response, "status_code", 201),
        }

    except WebPushException as error:
        status_code = None

        if error.response is not None:
            status_code = error.response.status_code

        return {
            "success": False,
            "status_code": status_code,
            "error": str(error),
            "expired": status_code in (404, 410),
        }

    except Exception as error:
        return {
            "success": False,
            "status_code": None,
            "error": str(error),
            "expired": False,
        }
