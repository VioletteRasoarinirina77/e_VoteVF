from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form   # Outils FastAPI (routeur, dépendances, fichiers, formulaires)
from sqlalchemy.orm import Session                                              # Session SQLAlchemy pour la BD
import shutil, os, random, string                                               # Manipulation fichiers, chemins, génération aléatoire
from datetime import datetime, date                                             # Dates et heures
from typing import List, Optional                                               # Typage Python (listes, optionnel)
from fastapi.security import OAuth2PasswordRequestForm                          # Formulaire OAuth2 (login)
from fastapi.responses import JSONResponse                                      # Réponse JSON personnalisée
from .. import models, schemas, database, auth                                  # Modules internes (modèles, schémas, BD, authentification)

router = APIRouter()                                                             # Création d'un routeur FastAPI
UPLOAD_DIR = "media/photos"                                                      # Dossier de stockage des photos
os.makedirs(UPLOAD_DIR, exist_ok=True)                                           # Crée le dossier s'il n'existe pas
# ----------------- Fonctions utilitaires -----------------

def validate_cin(cin: str):
    return len(cin) == 12 and cin.isdigit()  # CIN valide = 12 chiffres

def validate_tel(telephone: str):
    return len(telephone) == 10 and telephone.isdigit()  # Téléphone valide = 10 chiffres

def validate_age(dateNaissance: str):
    try:
        birth = datetime.strptime(dateNaissance, "%Y-%m-%d")  # Conversion string → date
        today = datetime.today()  # Date actuelle
        age = today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))  # Calcul âge réel
        return age >= 18  # Vérifie majorité
    except Exception:
        return False  # Format invalide


def generate_username(nom: str, prenom: str):
    return f"{nom.lower()}{prenom.lower()}{random.randint(100,999)}"  # Username unique

def generate_password():
    chars = string.ascii_letters + string.digits  # Lettres + chiffres
    return ''.join(random.choices(chars, k=8))  # Mot de passe aléatoire

def generate_vote_token(cin: str):
    timestamp = int(datetime.now().timestamp() * 1000)  # Temps unique (ms)
    cin_part = cin[-4:]  # Derniers chiffres du CIN
    random_part = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))  # Partie aléatoire
    return f"VOTE-{timestamp}-{cin_part}-{random_part}"  # Token unique


# ----------------- Création utilisateur -----------------

@router.post("/", response_model=schemas.UserDetail)
async def create_user(
    nom: str = Form(...),
    prenom: str = Form(...),
    cin: str = Form(...),
    dateNaissance: str = Form(...),
    adresse: str = Form(...),
    profession: str = Form(...),
    telephone: str = Form(...),
    role: str = Form(...),
    image: UploadFile = File(...),
    db: Session = Depends(database.get_db)
):

    # Vérification obligatoire image role admin
    if not image:
        raise HTTPException(status_code=400, detail="Photo obligatoire")

    # Validation CIN
    if not validate_cin(cin):
        raise HTTPException(status_code=400, detail="CIN invalide")

    # Validation téléphone
    if not validate_tel(telephone):
        raise HTTPException(status_code=400, detail="Téléphone invalide")

    # Vérification âge
    if not validate_age(dateNaissance):
        raise HTTPException(status_code=400, detail="Minimum 18 ans requis")

    # Génération username automatique
    username = generate_username(nom, prenom)

    # Vérifie unicité username
    if db.query(models.User).filter(models.User.username == username).first():
        raise HTTPException(status_code=400, detail="Username déjà utilisé")

    # Vérifie unicité CIN
    if db.query(models.User).filter(models.User.cin == cin).first():
        raise HTTPException(status_code=400, detail="CIN déjà utilisé")

    # Vérifie unicité téléphone
    if db.query(models.User).filter(models.User.telephone == telephone).first():
        raise HTTPException(status_code=400, detail="Téléphone déjà utilisé")

    # Génération mot de passe
    password = generate_password()

    # Hash mot de passe (sécurité)
    hashed_password = auth.hash_password(password)

    # Génération token de vote
    voteToken = generate_vote_token(cin)

    # Sauvegarde image
    image_path = None
    extension = image.filename.split(".")[-1]  # Extension fichier
    image_path = f"{UPLOAD_DIR}/{username}_{random.randint(1000,9999)}.{extension}"  # Nom unique

    with open(image_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)  # Enregistrement fichier

    # Création objet User
    user = models.User(
        nom=nom,
        prenom=prenom,
        cin=cin,
        dateNaissance=dateNaissance,
        adresse=adresse,
        profession=profession,
        telephone=telephone,
        role=role,
        username=username,
        password=hashed_password,
        voteToken=voteToken,
        photo=image_path
    )

    db.add(user)       # Ajout en base
    db.commit()        # Sauvegarde
    db.refresh(user)   # Recharge données

    # Retour réponse API
    return schemas.UserDetail(
        id=user.id,
        nom=user.nom,
        prenom=user.prenom,
        username=user.username,
        password=password,  # affiché UNE seule fois
        role=user.role,
        voteToken=user.voteToken,
        photo=user.photo,
        cin=user.cin,
        dateNaissance=user.dateNaissance,
        adresse=user.adresse,
        profession=user.profession,
        telephone=user.telephone
    )


# ----------------- Login -----------------

@router.post("/token") # implementation du jeton verifier
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(database.get_db)
):

    # Recherche utilisateur
    user = db.query(models.User).filter(models.User.username == form_data.username).first()

    # Vérification mot de passe
    if not user or not auth.verify_password(form_data.password, user.password):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")

    # Création token JWT
    access_token = auth.create_access_token(
        data={"sub": user.username, "role": user.role}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user.username,
        "role": user.role
    }


# ----------------- Utilisateurs -----------------

@router.get("/all")
def get_all_users(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_admin)  # accès admin
):
    return db.query(models.User).all()  # liste utilisateurs


@router.get("/count")
def get_users_count(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_admin)
):
    return {"count": db.query(models.User).count()}  # nombre utilisateurs