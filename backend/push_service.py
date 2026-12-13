
import json
import os

from dotenv import load_dotenv
from pywebpush import webpush, WebPushException

load_dotenv()

VAPID_PUBLIC_KEY = os.getenv("VAPID_PUBLIC_KEY")
VAPID_PRIVATE_KEY = os.getenv("VAPID_PRIVATE_KEY")
VAPID_SUBJECT = os.getenv("VAPID_SUBJECT")


def validate_vapid_config():
    missing = []

    if not VAPID_PUBLIC_KEY:
        missing.append("VAPID_PUBLIC_KEY")

    if not VAPID_PRIVATE_KEY:
        missing.append("VAPID_PRIVATE_KEY")

    if not VAPID_SUBJECT:
        missing.append("VAPID_SUBJECT")

    if missing:
        raise RuntimeError(
            "Konfigurasi VAPID belum lengkap: "
            + ", ".join(missing)
        )


def send_push_notification(subscription, title, body, url="/", tag=None):
    """
    Mengirim satu Web Push ke perangkat pengguna.
    """

    validate_vapid_config()

    payload = {
        "title": title,
        "body": body,
        "url": url,
        "tag": tag or "mypantryqu-notification",
    }

    try:
        response = webpush(
            subscription_info=subscription,
            data=json.dumps(payload),
            vapid_private_key=VAPID_PRIVATE_KEY,
            vapid_claims={
                "sub": VAPID_SUBJECT,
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
