@echo off
cd /d E:\Violette\VoteNumerique\VoteV2

echo Lancement du Backend...
start cmd /k "cd backend && uvicorn app.main:app --reload"

timeout /t 3

echo Lancement du Frontend...
start cmd /k "cd frontend1 && npm start"

echo.
echo ✅ Projet lancé !
echo.
echo 📍 Backend: http://localhost:8000
echo 📍 Frontend: http://localhost:3000
echo 📍 Docs API: http://localhost:8000/docs
echo.
pause