# backend/app/models.py
# Modèles SQLAlchemy pour la base de données du système de vote

from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, Date, Enum, BigInteger
from .database import Base
from sqlalchemy.orm import relationship  
import enum
from datetime import datetime


# ===============================
# 1. ÉNUMÉRATION DES RÔLES
# ===============================

class RoleEnum(str, enum.Enum):
    """Définit les deux rôles possibles dans l'application"""
    admin = "admin"      # Administrateur : peut gérer élections, candidats, voir résultats
    electeur = "electeur" # Électeur : peut voter et consulter son vote


# ===============================
# 2. MODÈLE ÉLECTION
# ===============================

class Election(Base):
    """
    Représente une élection (scrutin).
    Utilisation : créée par un admin, elle définit la période de vote.
    """
    __tablename__ = "elections"

    election_id = Column(Integer, primary_key=True, index=True)  # Identifiant unique
    titre = Column(String(100), nullable=False)                 # Titre de l'élection
    date_debut = Column(DateTime, nullable=False)               # Début du vote
    date_fin = Column(DateTime, nullable=False)                 # Fin du vote

    # Relations SQLAlchemy
    candidats = relationship("Candidat", back_populates="election")  # Un élection a plusieurs candidats
    votes = relationship("Vote", back_populates="election")          # Une élection a plusieurs votes


# ===============================
# 3. MODÈLE CANDIDAT
# ===============================

class Candidat(Base):
    """
    Représente un candidat participant à une élection.
    Utilisation : créé par un admin pour une élection donnée.
    """
    __tablename__ = "candidats"

    candidat_id = Column(Integer, primary_key=True, index=True)
    election_id = Column(Integer, ForeignKey("elections.election_id"))  # Clé étrangère vers l'élection
    nom = Column(String(100), nullable=False)
    prenom = Column(String(100), nullable=False)
    cin = Column(String(12), unique=True, index=True, nullable=False)   # Carte d'identité unique
    dateNaissance = Column(Date, nullable=False)
    adresse = Column(String, nullable=False)
    profession = Column(String, nullable=False)
    telephone = Column(String(10), unique=True, nullable=False)
    objectif = Column(String, nullable=False)      # Programme / objectif politique
    image_path = Column(String, nullable=True)     # Chemin vers la photo du candidat

    # Relations
    election = relationship("Election", back_populates="candidats")  # Le candidat appartient à une élection
    votes = relationship("Vote", back_populates="candidat")          # Un candidat peut recevoir plusieurs votes


# ===============================
# 4. MODÈLE VOTE (CENTRAL) - AVEC ANONYMISATION
# ===============================

class Vote(Base):
    """
    Stocke un vote de manière sécurisée et anonyme.
    Utilisation : créé par un électeur via l'endpoint de vote.
    Contient toutes les preuves cryptographiques et les identifiants anonymes.
    """
    __tablename__ = "votes"

    # Identifiants de base
    vote_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    election_id = Column(Integer, ForeignKey("elections.election_id"), index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)          # Lié à l'utilisateur (mais jamais exposé)
    candidat_id = Column(Integer, ForeignKey("candidats.candidat_id"), nullable=True)

    # === CHAMPS CRYPTOGRAPHIQUES (stockage sécurisé) ===
    vote_chiffre = Column(Text, nullable=False)           # Vote chiffré avec AES (Fernet)
    date_vote = Column(DateTime, default=datetime.now, index=True)
    signature = Column(Text, nullable=False)              # Signature RSA aveugle du vote
    vote_hash = Column(String(64), nullable=True)         # Hash SHA256 du vote clair
    paillier_ciphertext = Column(Text, nullable=True)     # Vecteur Paillier sérialisé (agrégation homomorphe)
    shami_shares = Column(Text, nullable=True)            # Parts Shamir du secret (optionnel)
    encryption_method = Column(String(50), default="AES-256-GCM")
    signature_algorithm = Column(String(50), default="RSA-2048-BLIND")
    verification_status = Column(String(20), default="pending")  # "pending", "verified", "invalid"
    verified_at = Column(DateTime, nullable=True)

    # === CHAMPS D'ANONYMISATION (cœur du système) ===
    # Ces champs permettent de lier un vote à un électeur sans révéler son identité réelle
    vote_token = Column(String(255), unique=True, index=True, nullable=True)        # Token unique généré par HMAC (préfixé par VOTE_)
    vote_identifier = Column(String(255), unique=True, index=True, nullable=True)   # Identifiant de vote haché avec secret maître
    user_blinded_id = Column(String(255), nullable=True)                            # Identifiant utilisateur aveuglé (PBKDF2)
    candidate_encrypted = Column(String(255), nullable=True)                        # Candidat choisi, chiffré avec clé dédiée
    voting_round_token = Column(String(100), nullable=True)                         # Token de session de vote (pour round)

    # Relations
    election = relationship("Election", back_populates="votes")
    candidat = relationship("Candidat", back_populates="votes")
    user = relationship("User", back_populates="votes")


# ===============================
# 5. MODÈLE UTILISATEUR (ÉLECTEUR / ADMIN)
# ===============================

class User(Base):
    """
    Représente un utilisateur (électeur ou administrateur).
    Utilisation : inscription, authentification, vote.
    Contient les informations personnelles + token de vote unique.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String, nullable=False)
    prenom = Column(String, nullable=False)
    cin = Column(String(12), unique=True, index=True, nullable=False)
    dateNaissance = Column(String, nullable=False)
    adresse = Column(String, nullable=False)
    profession = Column(String, nullable=False)
    telephone = Column(String(10), unique=True, nullable=False)
    role = Column(Enum(RoleEnum), default="electeur")    # "admin" ou "electeur"
    username = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)            # Mot de passe haché
    voteToken = Column(String, unique=True, nullable=False)   # Token secret pour voter (attribué à l'inscription)
    photo = Column(String, nullable=True)                # Photo de profil (optionnelle)

    # 🔐 Champ pour traçabilité (optionnel) : clé publique de l'utilisateur
    public_key = Column(Text, nullable=True)             # Peut être utilisée pour vérifier des signatures côté client

    # Relations
    votes = relationship("Vote", back_populates="user")  # Un utilisateur peut avoir plusieurs votes