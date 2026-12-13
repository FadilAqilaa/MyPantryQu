
import base64

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec


def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


# Generate EC P-256 key pair
private_key = ec.generate_private_key(ec.SECP256R1())

private_numbers = private_key.private_numbers()
public_numbers = private_key.public_key().public_numbers()

# Public key format Web Push: 65 bytes
public_bytes = (
    b"\x04"
    + public_numbers.x.to_bytes(32, "big")
    + public_numbers.y.to_bytes(32, "big")
)

# Private key format PEM untuk pywebpush
private_pem = private_key.private_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PrivateFormat.PKCS8,
    encryption_algorithm=serialization.NoEncryption(),
).decode()

print("\n========== VAPID KEYS ==========\n")

print("PUBLIC KEY:")
print(b64url(public_bytes))

print("\nPRIVATE KEY PEM:")
print(private_pem)

print("\n================================")
