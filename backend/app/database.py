# app/database.py - Configuration de la base de données

from sqlalchemy import create_engine                         # Crée le moteur de connexion
from sqlalchemy.ext.declarative import declarative_base     # Base pour les modèles SQLAlchemy
from sqlalchemy.orm import sessionmaker                     # Fabrique de sessions

DATABASE_URL = "mysql+pymysql://root:@localhost/vote_electronique"  # Chaîne de connexion MySQL (root, sans mot de passe)

engine = create_engine(DATABASE_URL)                         # Moteur SQLAlchemy (pool de connexions)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)  # Session locale (transaction manuelle)
Base = declarative_base()                                    # Classe mère pour tous les modèles

# Dépendance pour FastAPI
def get_db():
    db = SessionLocal()                                      # Crée une session
    try:
        yield db                                             # Donne la session à la requête
    finally:
        db.close()                                           # Ferme la session après la réponse