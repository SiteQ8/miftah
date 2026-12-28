"""Signs a contract, so that nobody can change it later."""
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa


def make_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=3072)


def sign(key, contract):
    return key.sign(contract, padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=32), hashes.SHA256())
