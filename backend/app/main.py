# app/main.py - Point d'entrée de l'API FastAPI

from fastapi import FastAPI                                      # Framework principal
from fastapi.middleware.cors import CORSMiddleware               # Middleware CORS (autoriser requêtes cross-origin)
from .routers import users, elections, candidats, votes, verify_face  # Routeurs des différentes fonctionnalités
from fastapi.staticfiles import StaticFiles                     # Servir fichiers statiques (images, etc.)

app = FastAPI(title="Vote Électronique API")                     # Instance FastAPI avec titre

# Configuration CORS (autoriser le frontend React sur le port 3000)
origins = [
    "http://localhost:3000",    # React via localhost
    "http://127.0.0.1:3000",    # React via IP locale
]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,      # Autoriser cookies/credentials
    allow_methods=["*"],         # Toutes les méthodes HTTP (GET, POST, PUT, DELETE...)
    allow_headers=["*"],         # Tous les en-têtes
    allow_origins=["*"],         # Toutes les origines (attention : large, mais pratique pour dev)
)

# Inclusion des routeurs avec préfixes et tags (documentation automatique)
app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(candidats.router, prefix="/candidats", tags=["Candidats"])
app.include_router(votes.router, prefix="/votes", tags=["Votes"])
app.include_router(verify_face.router, prefix="/verify", tags=["Face Verification"])
app.include_router(elections.router, prefix="/elections", tags=["Elections"])

# Montage des fichiers statiques : dossier "media" accessible via "/media"
app.mount("/media", StaticFiles(directory="media"), name="media")

# Route racine simple pour tester que l'API fonctionne
@app.get("/")
def root():
    return {"message": "Bienvenue sur le système de vote électronique"}

# Commande de lancement (commente) :
# uvicorn app.main:app --reload