# app/__init__.py
from fastapi import FastAPI
from .routers import users, elections, candidats, votes

# Création de l'application FastAPI
app = FastAPI(
    title="Vote Électronique API",
    description="API pour le système de vote électronique avec chiffrement et signatures",
    version="1.0.0"
)

# Inclusion des routers
app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(elections.router, prefix="/elections", tags=["Elections"])
app.include_router(candidats.router, prefix="/candidats", tags=["Candidats"])
app.include_router(votes.router, prefix="/votes", tags=["Votes"])

# Point d'accueil simple
@app.get("/")
def root():
    return {"message": "Bienvenue sur l'API de Vote Électronique"}
