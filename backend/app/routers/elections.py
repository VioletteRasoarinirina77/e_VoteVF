from fastapi import APIRouter, Depends, HTTPException           # Outils FastAPI (routeur, dépendances, erreurs)
from sqlalchemy.orm import Session                              # Session SQLAlchemy pour la BD
from typing import List                                         # Typage liste
from datetime import datetime, date, time                       # Gestion des dates et heures
from .. import models, schemas, database                        # Modules internes (modèles, schémas, BD)
from ..auth import get_current_admin, get_current_user          # Dépendances d'authentification (admin, utilisateur)
from sqlalchemy import func                                     # Fonctions SQL (COUNT, SUM, etc.)

router = APIRouter()
def convert_election_to_date(election):
    # Convertit date_debut de datetime en date si nécessaire
    if isinstance(election.date_debut, datetime):
        election.date_debut = election.date_debut.date()
    # Convertit date_fin de datetime en date si nécessaire
    if isinstance(election.date_fin, datetime):
        election.date_fin = election.date_fin.date()
    return election

def get_election_statut(election) -> str:
    now = datetime.now()                                      # Date/heure actuelle
    # Début : datetime ou combine avec 00:00:00
    debut = election.date_debut if isinstance(election.date_debut, datetime) \
            else datetime.combine(election.date_debut, time.min)
    # Fin : datetime ou combine avec 23:59:59
    fin = election.date_fin if isinstance(election.date_fin, datetime) \
            else datetime.combine(election.date_fin, time.max)
    # Comparaison avec now
    if now < debut:
        return "a_venir"      # Élection future
    elif now > fin:
        return "terminee"     # Élection terminée
    return "en_cours"         # Élection en cours



# -------------------
# GET - élections actives (en cours) #Ce code récupère la liste des élections actuellement actives (entre la date de début et de fin) et retourne leurs données formatées pour l’utilisateur connecté.

# -------------------
@router.get("/", response_model=List[schemas.ElectionOut])
def read_elections(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    now = datetime.now()
    elections = db.query(models.Election).filter(
        models.Election.date_debut <= now,
        models.Election.date_fin >= now
    ).all()
    return [convert_election_to_date(e) for e in elections]

# -------------------
# GET - élections futures #Ce code récupère toutes les élections dont la date de début est dans le futur et retourne leurs informations formatées à l’utilisateur connecté.
# -------------------
@router.get("/future", response_model=List[schemas.ElectionOut])
def read_future_elections(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    now = datetime.now()
    future_elections = db.query(models.Election).filter(
        models.Election.date_debut > now
    ).all()
    return [convert_election_to_date(e) for e in future_elections]

# -------------------
# POST - création d'une élection (admin uniquement) Ce code permet à un administrateur de créer une élection en définissant ses dates de début et de fin (ajustées aux heures complètes de la journée), puis en l’enregistrant dans la base de données.

# -------------------
from datetime import datetime, time

@router.post("/", response_model=schemas.ElectionOut)
def create_election(
    election: schemas.ElectionCreate,
    db: Session = Depends(database.get_db),
    current_admin: models.User = Depends(get_current_admin)
):
    # Début : 00:00:00
    date_debut = datetime.combine(election.date_debut, time.min)

    # Fin : 23:59:59
    date_fin = datetime.combine(election.date_fin, time.max)

    db_election = models.Election(
        titre=election.titre,
        date_debut=date_debut,
        date_fin=date_fin
    )

    db.add(db_election)
    db.commit()
    db.refresh(db_election)
    return convert_election_to_date(db_election)


# -------------------
# GET - candidats d'une élection spécifique  #Ce code permet de récupérer les candidats d’une élection donnée uniquement si elle existe et est actuellement active, sinon il renvoie une erreur.

# -------------------
@router.get("/{election_id}/candidats/", response_model=List[schemas.CandidatOut])
def read_candidats_for_election(
    election_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    election = db.query(models.Election).filter(
        models.Election.election_id == election_id
    ).first()
    if not election:
        raise HTTPException(status_code=404, detail="Élection non trouvée")

    # --- Comparaison avec datetime.now() au lieu de date.today() ---
    now = datetime.now()
    if not (election.date_debut <= now <= election.date_fin):
        raise HTTPException(status_code=400, detail="Élection inactive")

    candidats = db.query(models.Candidat).filter(
        models.Candidat.election_id == election_id
    ).all()
    return candidats

# -------------------
# GET - Toutes les élections (admin uniquement) #Ce code récupère toutes les élections de la base de données et ajoute pour chacune le nombre de candidats associés avant de les retourner.

# -------------------
@router.get("/all", response_model=List[schemas.ElectionOut])
def get_all_elections(db: Session = Depends(database.get_db)):
    elections = db.query(models.Election).all()

    elections_with_count = []
    for e in elections:
        candidats_count = db.query(func.count(models.Candidat.candidat_id)) \
                            .filter(models.Candidat.election_id == e.election_id).scalar()
        e_dict = convert_election_to_date(e).__dict__
        e_dict["candidats_count"] = candidats_count
        elections_with_count.append(e_dict)

    return elections_with_count



# -------------------
# GET - élections actives aujourd'hui #Ce code récupère les élections en cours aujourd’hui (entre date de début et date de fin) et renvoie une erreur si aucune élection active n’est trouvée.

# -------------------
@router.get("/active", response_model=List[schemas.ElectionOut])
def get_active_elections(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    now = datetime.now()
    active_elections = db.query(models.Election).filter(
        models.Election.date_debut <= now,
        models.Election.date_fin >= now
    ).all()

    if not active_elections:
        raise HTTPException(status_code=404, detail="Aucune élection active aujourd'hui.")

    return [convert_election_to_date(e) for e in active_elections]



# -------------------
# GET - Toutes les élections (alias pour compatibilité) #Ce code est une route de compatibilité qui retourne toutes les élections avec le nombre de candidats associés à chacune, pour assurer le bon fonctionnement du frontend existant.

# -------------------
@router.get("/elections", response_model=List[schemas.ElectionOut])
def get_all_elections_alias(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Alias pour /elections/ pour compatibilité avec le frontend existant"""
    elections = db.query(models.Election).all()
    
    elections_with_count = []
    for e in elections:
        candidats_count = db.query(func.count(models.Candidat.candidat_id)) \
                            .filter(models.Candidat.election_id == e.election_id).scalar()
        e_dict = convert_election_to_date(e).__dict__
        e_dict["candidats_count"] = candidats_count
        elections_with_count.append(e_dict)

    return elections_with_count
@router.get("/{election_id}/results", response_model=schemas.ResultatSchema)
def get_election_results(
    election_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user),  # ← get_current_user au lieu de get_current_admin
):
    # 1. Vérifier que l'élection existe
    election = db.query(models.Election).filter(
        models.Election.election_id == election_id
    ).first()
    if not election:
        raise HTTPException(status_code=404, detail="Élection non trouvée")

    # 2. Récupérer tous les candidats
    candidats = db.query(models.Candidat).filter(
        models.Candidat.election_id == election_id
    ).all()

    # 3. Compter les votes par candidat
    total_votes = 0
    results = []

    for c in candidats:
        vote_count = (
            db.query(func.count(models.Vote.vote_id))
            .filter(models.Vote.candidat_id == c.candidat_id)
            .scalar()
        ) or 0
        total_votes += vote_count
        results.append({
            "candidat_id": c.candidat_id,
            "nom":         c.nom,
            "prenom":      c.prenom,
            "vote_count":  vote_count,
            "percentage":  0.0,
            "image_path":  getattr(c, "image_path", None),
            "objectif":    getattr(c, "objectif",   None),
        })

    # 4. Calculer les pourcentages et trier par votes décroissants
    if total_votes > 0:
        for r in results:
            r["percentage"] = round((r["vote_count"] / total_votes) * 100, 2)

    results.sort(key=lambda x: x["vote_count"], reverse=True)

    # 5. Attribuer les rangs
    for i, r in enumerate(results):
        r["rang"] = i + 1

    # 6. Identifier le gagnant (1er au classement)
    gagnant = results[0] if results else None

    # 7. Calculer le taux de participation
    total_electeurs = db.query(func.count(models.User.id)).scalar() or 0
    taux_participation = (
        round((total_votes / total_electeurs) * 100, 2)
        if total_electeurs > 0 else 0.0
    )

    # 8. Statut de l'élection
    statut = get_election_statut(election)

    return {
        "election_id":        election_id,
        "titre":              election.titre,
        "date_debut":         election.date_debut,
        "date_fin":           election.date_fin,
        "statut":             statut,
        "candidats":          results,
        "total_votes":        total_votes,
        "taux_participation": taux_participation,
        "total_electeurs":    total_electeurs,
        "gagnant":            gagnant,
        "meta":               {},
    }
