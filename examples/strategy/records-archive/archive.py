"""Wraps the key of each loan file before it goes to the archive."""
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa


def wrap(key_bytes):
    archive_key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    return archive_key.public_key().encrypt(
        key_bytes,
        padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None),
    )
