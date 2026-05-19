# app/routers/candidats.py
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form   # Outils FastAPI (routeur, dépendances, fichiers, formulaires)
from fastapi.responses import FileResponse                                      # Réponse fichier (images)
from sqlalchemy.orm import Session                                              # Session SQLAlchemy pour la BD
from typing import List, Optional                                               # Typage listes et optionnel
from datetime import datetime, date                                             # Gestion dates et heures
import shutil                                                                    # Copie fichiers (upload)
import os                                                                        # Chemins et dossiers
import random                                                                    # Génération aléatoire (non utilisé ici)
import string                                                                    # Chaînes (non utilisé)
from .. import models, schemas, database                                        # Modules internes (modèles, schémas, BD)
from ..auth import get_current_admin, get_current_user                          # Dépendances d'authentification (admin, utilisateur)
from sqlalchemy.orm import joinedload                                           # Chargement eager (évite N+1)
from fastapi import Query                                                        # Paramètres de requête

router = APIRouter(tags=["Candidats"])                                           # Routeur pour les candidats
UPLOAD_DIRECTORY = "uploads/candidats"                                           # Dossier de stockage des images
os.makedirs(UPLOAD_DIRECTORY, exist_ok=True)                                     # Crée le dossier s'il n'existe pas

# ----------------- Fonctions utilitaires -----------------#Ce code vérifie si un CIN contient 12 chiffres, si un numéro de téléphone contient 10 chiffres et si une personne a au moins 18 ans.
def validate_cin(cin: str):
    return len(cin) == 12 and cin.isdigit()

def validate_tel(telephone: str):
    return len(telephone) == 10 and telephone.isdigit()

def validate_age(date_naissance: date):
    today = date.today()
    age = today.year - date_naissance.year - ((today.month, today.day) < (date_naissance.month, date_naissance.day))
    return age >= 18# post

# -------------------
# GET - Tous les candidats des élections actives#Ce code récupère tous les candidats liés aux élections actuellement actives en vérifiant que la date du jour se situe entre la date de début et de fin des élections.
# -------------------
@router.get("/", response_model=List[schemas.CandidatOut])
def read_candidats(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    now = datetime.now().date()
    active_elections = db.query(models.Election).filter(
        models.Election.date_debut <= now,
        models.Election.date_fin >= now
    ).all()

    if not active_elections:
        return []

    active_ids = [e.election_id for e in active_elections]

    return db.query(models.Candidat).filter(
        models.Candidat.election_id.in_(active_ids)
    ).all()

# -------------------
# GET - Candidats d'une élection spécifique#Ce code récupère les candidats d’une élection précise si elle existe et est actuellement active, sinon il renvoie une erreur.

# -------------------
@router.get("/election/{election_id}", response_model=List[schemas.CandidatOut])
def read_candidats_by_election(
    election_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    election = db.query(models.Election).filter(models.Election.election_id == election_id).first()

    if not election:
        raise HTTPException(status_code=404, detail="Élection non trouvée")

    now = datetime.now().date()
    if not (election.date_debut <= now <= election.date_fin):
        raise HTTPException(status_code=400, detail="Élection inactive")

    return db.query(models.Candidat).filter(
        models.Candidat.election_id == election_id
    ).all()

# -------------------
# GET - Tous les candidats (Admin uniquement) # Ce code permet à un administrateur de récupérer la liste de tous les candidats avec recherche, filtre par élection, tri et pagination.

# -------------------





@router.get("/all", response_model=List[schemas.CandidatWithElection])
def get_all_candidats(
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin),
    offset: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("nom"),
    sort_order: Optional[str] = Query("asc"),
    election_id: Optional[int] = Query(None)  # <-- nouveau paramètre
):
    query = db.query(models.Candidat).options(joinedload(models.Candidat.election))

    if search:
        search_term = f"%{search.lower()}%"
        query = query.filter(
            (models.Candidat.nom.ilike(search_term)) |
            (models.Candidat.prenom.ilike(search_term))
        )

    if election_id is not None:
        query = query.filter(models.Candidat.election_id == election_id)

    sort_col = getattr(models.Candidat, sort_by, None)
    if sort_col is None:
        sort_col = models.Candidat.nom

    if sort_order == "desc":
        sort_col = sort_col.desc()
    else:
        sort_col = sort_col.asc()

    query = query.order_by(sort_col)

    candidats = query.offset(offset).limit(limit).all()
    return candidats





# -------------------
# POST - Ajouter un candidat #Ce code permet à un administrateur d’ajouter un nouveau candidat à une élection en enregistrant ses informations personnelles ainsi qu’une image facultative.

# -------------------
@router.post("/", response_model=schemas.CandidatDetail)
async def add_candidat(
    election_id: int = Form(...),
    nom: str = Form(...),
    prenom: str = Form(...),
    cin: str = Form(...),
    dateNaissance: str = Form(...),
    adresse: str = Form(...),
    profession: str = Form(...),
    telephone: str = Form(...),
    objectif: str = Form(...),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    # Validation du format de date
    try:
        birth_date = datetime.strptime(dateNaissance, '%Y-%m-%d').date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
    
    # Validation de l'âge
    if not validate_age(birth_date):
        raise HTTPException(status_code=400, detail="Le candidat doit avoir au moins 18 ans")
    
    # Validation du CIN
    if not validate_cin(cin):
        raise HTTPException(status_code=400, detail="CIN invalide. Doit contenir 12 chiffres")
    
    # Validation du téléphone
    if not validate_tel(telephone):
        raise HTTPException(status_code=400, detail="Téléphone invalide. Doit contenir 10 chiffres")
    
    # Vérifier si le CIN existe déjà
    existing_cin = db.query(models.Candidat).filter(models.Candidat.cin == cin).first()
    if existing_cin:
        raise HTTPException(status_code=400, detail="Ce CIN existe déjà")
    
    # Vérifier si le téléphone existe déjà
    existing_phone = db.query(models.Candidat).filter(models.Candidat.telephone == telephone).first()
    if existing_phone:
        raise HTTPException(status_code=400, detail="Ce téléphone existe déjà")

    # Vérifier que l'élection existe
    election = db.query(models.Election).filter(models.Election.election_id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Élection non trouvée")

    # Gérer l'upload de l'image
    image_path = None
    if image:
        if not image.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="Le fichier doit être une image")
        
        # Vérifier la taille du fichier (max 5MB)
        if image.size > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="L'image ne doit pas dépasser 5MB")
        
        # Générer un nom de fichier unique
        file_extension = os.path.splitext(image.filename)[1]
        unique_filename = f"{cin}_{nom}_{prenom}_{datetime.now().strftime('%Y%m%d_%H%M%S')}{file_extension}"
        file_path = os.path.join(UPLOAD_DIRECTORY, unique_filename)
        
        # Sauvegarder le fichier
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        
        # Stocker seulement le nom du fichier
        image_path = unique_filename

    # Créer le candidat
    candidat = models.Candidat(
        election_id=election_id,
        nom=nom,
        prenom=prenom,
        cin=cin,
        dateNaissance=birth_date,
        adresse=adresse,
        profession=profession,
        telephone=telephone,
        objectif=objectif,
        image_path=image_path
    )

    db.add(candidat)
    db.commit()
    db.refresh(candidat)
    return candidat

# -------------------
# GET - Servir l'image d'un candidat # Ce code permet d’afficher l’image d’un candidat à partir de son nom de fichier, ou renvoie une erreur si elle n’existe pas.

# -------------------
@router.get("/images/{filename}")
async def get_candidat_image(filename: str):
    file_path = os.path.join(UPLOAD_DIRECTORY, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image non trouvée")
    
    return FileResponse(file_path)

# -------------------
# GET - Détails d'un candidat spécifique #Ce code permet de récupérer les détails d’un candidat spécifique à partir de son identifiant, ou renvoie une erreur s’il n’existe pas.

# -------------------
@router.get("/{candidat_id}", response_model=schemas.CandidatDetail)
def get_candidat(
    candidat_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    candidat = db.query(models.Candidat).filter(models.Candidat.candidat_id == candidat_id).first()
    
    if not candidat:
        raise HTTPException(status_code=404, detail="Candidat non trouvé")
    
    return candidat

# -------------------
# PUT - Modifier un candidat
# -------------------
@router.put("/{candidat_id}", response_model=schemas.CandidatDetail)
async def update_candidat(
    candidat_id: int,
    election_id: int = Form(None),
    nom: str = Form(None),
    prenom: str = Form(None),
    cin: str = Form(None),
    dateNaissance: str = Form(None),
    adresse: str = Form(None),
    profession: str = Form(None),
    telephone: str = Form(None),
    objectif: str = Form(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    candidat = db.query(models.Candidat).filter(models.Candidat.candidat_id == candidat_id).first()
    
    if not candidat:
        raise HTTPException(status_code=404, detail="Candidat non trouvé")
    
    # Validation du format 0de date si fournie
    birth_date = None
    if dateNaissance:
        try:
            birth_date = datetime.strptime(dateNaissance, '%Y-%m-%d').date()
            # Validation de l'âge
            if not validate_age(birth_date):
                raise HTTPException(status_code=400, detail="Le candidat doit avoir au moins 18 ans")
        except ValueError:
            raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
    
    # Validation du CIN si fourni
    if cin and not validate_cin(cin):
        raise HTTPException(status_code=400, detail="CIN invalide. Doit contenir 12 chiffres")
    
    # Validation du téléphone si fourni
    if telephone and not validate_tel(telephone):
        raise HTTPException(status_code=400, detail="Téléphone invalide. Doit contenir 10 chiffres")
    
    # Vérifier si le CIN existe déjà (pour un autre candidat)
    if cin and cin != candidat.cin:
        existing_cin = db.query(models.Candidat).filter(models.Candidat.cin == cin, models.Candidat.candidat_id != candidat_id).first()
        if existing_cin:
            raise HTTPException(status_code=400, detail="Ce CIN existe déjà")
    
    # Vérifier si le téléphone existe déjà (pour un autre candidat)
    if telephone and telephone != candidat.telephone:
        existing_phone = db.query(models.Candidat).filter(models.Candidat.telephone == telephone, models.Candidat.candidat_id != candidat_id).first()
        if existing_phone:
            raise HTTPException(status_code=400, detail="Ce téléphone existe déjà")

    # Vérifier que l'élection existe si elle est modifiée
    if election_id and election_id != candidat.election_id:
        election = db.query(models.Election).filter(models.Election.election_id == election_id).first()
        if not election:
            raise HTTPException(status_code=404, detail="Élection non trouvée")

    # Mettre à jour les champs
    if election_id:
        candidat.election_id = election_id
    if nom:
        candidat.nom = nom
    if prenom:
        candidat.prenom = prenom
    if cin:
        candidat.cin = cin
    if birth_date:
        candidat.dateNaissance = birth_date
    if adresse:
        candidat.adresse = adresse
    if profession:
        candidat.profession = profession
    if telephone:
        candidat.telephone = telephone
    if objectif:
        candidat.objectif = objectif

    # Gérer l'upload de la nouvelle image
    if image:
        if not image.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="Le fichier doit être une image")
        
        # Vérifier la taille du fichier (max 5MB)
        if image.size > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="L'image ne doit pas dépasser 5MB")
        
        # Supprimer l'ancienne image si elle existe
        if candidat.image_path:
            old_image_path = os.path.join(UPLOAD_DIRECTORY, candidat.image_path)
            if os.path.exists(old_image_path):
                os.remove(old_image_path)
        
        # Générer un nom de fichier unique
        file_extension = os.path.splitext(image.filename)[1]
        unique_filename = f"{candidat.cin}_{candidat.nom}_{candidat.prenom}_{datetime.now().strftime('%Y%m%d_%H%M%S')}{file_extension}"
        file_path = os.path.join(UPLOAD_DIRECTORY, unique_filename)
        
        # Sauvegarder le fichier
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        
        # Stocker seulement le nom du fichier
        candidat.image_path = unique_filename

    db.commit()
    db.refresh(candidat)
    return candidat

# -------------------
# DELETE - Supprimer un candidat (Admin uniquement)
# -------------------
@router.delete("/{candidat_id}")
def delete_candidat(
    candidat_id: int,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    candidat = db.query(models.Candidat).filter(models.Candidat.candidat_id == candidat_id).first()
    
    if not candidat:
        raise HTTPException(status_code=404, detail="Candidat non trouvé")
    
    # Supprimer l'image associée si elle existe
    if candidat.image_path:
        image_path = os.path.join(UPLOAD_DIRECTORY, candidat.image_path)
        if os.path.exists(image_path):
            os.remove(image_path)
    
    db.delete(candidat)
    db.commit()
    
    return {"message": "Candidat supprimé avec succès"}



@router.get("/count")
def get_candidats_count(db: Session = Depends(database.get_db)):
    count = db.query(models.Candidat).count()
    return {"count": count}