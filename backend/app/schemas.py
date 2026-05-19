# app/schemas.py
from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime, date
from enum import Enum
from fastapi import UploadFile

class RoleEnum(str, Enum):
    admin = "admin"
    electeur = "electeur"

# ------------------ USERS ------------------

class UserDetail(BaseModel):
    id: int
    nom: str
    prenom: str
    username: str
    password: str
    role: str
    voteToken: str
    photo: Optional[str] = None
    cin: str
    dateNaissance: date
    adresse: str
    profession: str
    telephone: str
    public_key: Optional[str] = None

    class Config:
        from_attributes = True

class UserOut(BaseModel):
    id: int
    nom: str
    prenom: str
    username: str
    role: RoleEnum
    voteToken: str
    photo: Optional[str] = None
    cin: str
    dateNaissance: date
    adresse: str
    profession: str
    telephone: str
    public_key: Optional[str] = None

    class Config:
        from_attributes = True

class TokenRequest(BaseModel):
    username: str
    password: str

# ------------------ ELECTIONS ------------------

class ElectionCreate(BaseModel):
    titre: str
    date_debut: datetime
    date_fin: datetime

    @validator('date_debut', 'date_fin', pre=True)
    def parse_date(cls, value):
        if isinstance(value, str):
            try:
                return datetime.strptime(value, '%Y-%m-%d').date()
            except ValueError:
                raise ValueError("Le format de date doit être YYYY-MM-DD")
        return value

class ElectionOut(BaseModel):
    election_id: int
    titre: str
    date_debut: datetime
    date_fin: datetime
    candidats_count: Optional[int] = 0  

    class Config:
        from_attributes = True

class ElectionBase(BaseModel):
    election_id: int
    titre: str

    class Config:
        from_attributes = True

# ------------------ CANDIDATS ------------------

class CandidatCreate(BaseModel):
    election_id: int
    nom: str
    prenom: str
    cin: str
    dateNaissance: str
    adresse: str
    profession: str
    telephone: str
    objectif: str
    image: Optional[UploadFile] = None

class CandidatOut(BaseModel):
    candidat_id: int
    election_id: int
    nom: str
    prenom: str
    cin: str
    dateNaissance: date
    adresse: str
    profession: str
    telephone: str
    objectif: str
    image_path: Optional[str] = None

    class Config:
        from_attributes = True

class CandidatDetail(BaseModel):
    candidat_id: int
    election_id: int
    nom: str
    prenom: str
    cin: str
    dateNaissance: date
    adresse: str
    profession: str
    telephone: str
    objectif: str
    image_path: Optional[str] = None

    class Config:
        from_attributes = True

class ElectionSimple(BaseModel):
    election_id: int
    titre: str

    class Config:
        from_attributes = True

class CandidatWithElection(BaseModel):
    candidat_id: int
    election_id: int
    nom: str
    prenom: str
    cin: str
    dateNaissance: date
    adresse: str
    profession: str
    telephone: str
    objectif: str
    image_path: Optional[str] = None
    election: ElectionSimple

    class Config:
        from_attributes = True

# ------------------ VOTES (SÉCURISÉS ET ANONYMES) ------------------

class VoteCreate(BaseModel):
    election_id: int
    candidat_id: int

class VoteOut(BaseModel):
    """Réponse de vote standard (à éviter - utiliser VoteOutAnonyme à la place)"""
    vote_id: int
    vote_chiffre: str
    signature: str
    vote_hash: Optional[str] = None
    verification_status: Optional[str] = None
    date_vote: Optional[datetime] = None

    class Config:
        from_attributes = True


class VoteOutAnonyme(BaseModel):
    """
    Réponse de vote ANONYME - SANS user_id ni candidat_id
    C'est le schéma à utiliser pour toutes les réponses de vote
    """
    vote_id: int
    vote_token: Optional[str] = None
    vote_identifier: Optional[str] = None
    user_blinded_id: Optional[str] = None
    voting_round_token: Optional[str] = None
    vote_chiffre: str
    date_vote: Optional[datetime] = None
    verification_status: Optional[str] = None

    class Config:
        from_attributes = True


class VoteOutPublic(BaseModel):
    """
    Réponse publique pour la vérification d'intégrité
    Accessible à tous sans authentification
    """
    vote_token: str
    is_valid: bool
    signature_valid: bool
    hash_valid: bool
    timestamp: datetime
    voting_round: Optional[str] = None
    verification_status: Optional[str] = None
    note: str

    class Config:
        from_attributes = True


class AnonymousVoteListResponse(BaseModel):
    """
    Liste des votes anonymes pour l'admin
    Utilisé par l'endpoint GET /admin/votes-anonymes/{election_id}
    """
    election_id: int
    total_votes: int
    votes: List[VoteOutAnonyme]
    note: str


class VoteDetail(BaseModel):
    """
    Détail complet d'un vote avec informations de sécurité
    RÉSERVÉ À L'ADMIN UNIQUEMENT
    """
    vote_id: int
    election_id: int
    candidat_id: Optional[int]
    user_id: int
    vote_chiffre: str
    signature: str
    vote_hash: Optional[str]
    encryption_method: Optional[str]
    signature_algorithm: Optional[str]
    verification_status: Optional[str]
    date_vote: datetime
    verified_at: Optional[datetime]

    class Config:
        from_attributes = True


class DecryptedVoteResponse(BaseModel):
    """
    Réponse pour le déchiffrement de vote par l'admin
    Utilisé par l'endpoint GET /admin/decrypt/{vote_id}
    """
    vote_id: int
    vote_token: str
    decrypted_data: dict
    voter_info: dict
    audit_note: str


class VoteVerificationResponse(BaseModel):
    """Réponse pour la vérification d'intégrité d'un vote"""
    vote_id: int
    is_valid: bool
    signature_valid: bool
    hash_valid: Optional[bool]
    integrity_valid: bool
    message: str
    timestamp: datetime


class CandidatVotesOut(BaseModel):
    candidat_id: int
    nom: str
    prenom: str
    votes: List[VoteOutAnonyme] = []  # Utilise VoteOutAnonyme au lieu de VoteOut

    class Config:
        from_attributes = True


class CandidatResultOut(BaseModel):
    candidat_id: int
    nom: str
    prenom: str
    vote_count: int
    percentage: float = 0.0
    rang: Optional[int] = None
    image_path: Optional[str] = None
    objectif: Optional[str] = None

    class Config:
        from_attributes = True


class SecurityMetadata(BaseModel):
    """Métadonnées de sécurité pour les résultats"""
    encryption_methods: List[str]
    hash_algorithm: str
    signature_algorithm: str
    total_votes_verified: int
    verified_votes: int
    invalid_votes: int
    integrity_rate: float
    shamir_enabled: bool
    paillier_enabled: bool


class AnonymityProof(BaseModel):
    """Preuve d'anonymat pour les résultats"""
    total_anonymous_votes: int
    verification_method: str
    anonymity_guarantee: str
    user_ids_never_exposed: bool
    candidate_ids_never_exposed: bool


class ResultatSchema(BaseModel):
    """Schéma des résultats d'élection avec preuve d'anonymat"""
    election_id: int
    titre: str
    date_debut: datetime
    date_fin: datetime
    statut: str
    candidats: List[CandidatResultOut]
    total_votes: int = 0
    taux_participation: float = 0.0
    total_electeurs: int = 0
    gagnant: Optional[CandidatResultOut] = None
    anonymity_proof: Optional[AnonymityProof] = None
    security_metadata: Optional[SecurityMetadata] = None
    meta: Optional[dict] = {}
    results_are_anonymous: bool = True
    note: Optional[str] = None


class AnonymousResultsResponse(BaseModel):
    """Schéma spécifique pour les résultats anonymes (endpoint /{election_id}/results-anonymes)"""
    election_id: int
    titre: str
    date_debut: datetime
    date_fin: datetime
    statut: str
    candidats: List[CandidatResultOut]
    total_votes: int
    taux_participation: float
    anonymity_proof: AnonymityProof
    results_are_anonymous: bool
    note: str

# ------------------ STATISTIQUES DE SÉCURITÉ ------------------

class SecurityStats(BaseModel):
    """Statistiques globales de sécurité"""
    total_votes: int
    encrypted_votes: int
    signed_votes: int
    verified_votes: int
    encryption_rate: float
    signing_rate: float
    verification_rate: float
    active_encryption: str
    active_signature: str


class PublicKeyResponse(BaseModel):
    """Réponse pour la clé publique"""
    public_key: str
    algorithm: str
    key_size: int
    usage: str
    fingerprint: str


# ------------------ REQUÊTES POUR ADMIN ------------------

class AdminVoteQuery(BaseModel):
    """Requête pour l'admin pour voir les votes (avec déchiffrement)"""
    election_id: int
    include_decrypted: bool = False
    admin_token: str


class AuditLogEntry(BaseModel):
    """Entrée de log d'audit"""
    action: str
    user_id: int
    timestamp: datetime
    details: dict
    ip_address: Optional[str] = None


class DeanonymizeRequest(BaseModel):
    """Requête pour déanonymiser un vote (cas d'urgence légale)"""
    vote_id: int
    reason: str
    admin_notes: Optional[str] = None


class DeanonymizeResponse(BaseModel):
    """Réponse pour la déanonymisation d'un vote"""
    vote_id: int
    vote_token: str
    user_info: dict
    candidat_id: int
    date_vote: datetime
    deanonymization_reason: str
    deanonymized_by: str
    audit_id: str
    warning: str