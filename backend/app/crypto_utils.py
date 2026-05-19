from cryptography.fernet import Fernet
import hashlib

SECRET_KEY = Fernet.generate_key()
fernet = Fernet(SECRET_KEY)

def encrypt_vote(choix: str) -> str:
    return fernet.encrypt(choix.encode()).decode()

def decrypt_vote(vote_chiffre: str) -> str:
    return fernet.decrypt(vote_chiffre.encode()).decode()

def sign_vote(vote_chiffre: str, user_id: int) -> str:
    return hashlib.sha256((vote_chiffre + str(user_id)).encode()).hexdigest()

def verify_signature(vote_chiffre: str, signature: str, user_id: int) -> bool:
    return hashlib.sha256((vote_chiffre + str(user_id)).encode()).hexdigest() == signature
