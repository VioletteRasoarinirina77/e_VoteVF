from fastapi import APIRouter, Depends, HTTPException   # Outils FastAPI (routeur, dépendances, erreurs)
from sqlalchemy.orm import Session                      # Session SQLAlchemy pour la BD
from deepface import DeepFace                           # Reconnaissance faciale
import cv2                                              # OpenCV (manipulation d'images)
import numpy as np                                      # Tableaux numériques (images)
from PIL import Image                                   # Lecture/écriture d'images
import base64                                           # Décodage d'images encodées en base64
from io import BytesIO                                  # Flux mémoire pour bytes
from .. import database, auth, models                   # Modules internes : BD, authentification, modèles
import os                                               # Gestion des chemins de fichiers
import traceback                                        # Détail des erreurs (logs)
import logging                                          # Journalisation
router = APIRouter()
#DeepFace est une bibliothèque Python de reconnaissance faciale et facenet  c'est le modèle de référence pour la précision
# Configuration du logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def get_user_identifier(user) -> str:
    """
    Récupère l'identifiant de l'utilisateur de manière robuste.
    Essaie différents attributs possibles : email, username, user_email, etc.
    """
    return (getattr(user, 'email', None) or 
            getattr(user, 'username', None) or 
            getattr(user, 'user_email', None) or 
            getattr(user, 'login', None) or
            f"User_ID_{user.id}")

def preprocess_image(img_array):# coverture l'image en RGB uniquement 
    """
    Prétraitement MINIMAL : conversion RGB uniquement, sans altération.
    DeepFace applique déjà ses propres améliorations.
    """
    if len(img_array.shape) == 2:
        img_array = cv2.cvtColor(img_array, cv2.COLOR_GRAY2RGB)
    elif len(img_array.shape) == 3 and img_array.shape[2] == 4:
        img_array = cv2.cvtColor(img_array, cv2.COLOR_RGBA2RGB)
    return img_array

def preprocess_image(img_array):                                       # Définit la fonction de prétraitement
    # coverture l'image en RGB uniquement                              # Commentaire original (faute: "coverture")
    """
    Prétraitement MINIMAL : conversion RGB uniquement, sans altération.
    DeepFace applique déjà ses propres améliorations.
    """                                                                # Docstring expliquant le rôle
    if len(img_array.shape) == 2:                                     # Vérifie si image en niveaux de gris (2D)
        img_array = cv2.cvtColor(img_array, cv2.COLOR_GRAY2RGB)       # Convertit gris → RGB (3 canaux)
    elif len(img_array.shape) == 3 and img_array.shape[2] == 4:       # Vérifie si image RGBA (4 canaux)
        img_array = cv2.cvtColor(img_array, cv2.COLOR_RGBA2RGB)       # Supprime canal Alpha → RGB
    return img_array                                                   # Retourne l'image en RGB

def load_image_from_base64(base64_str: str):                           # Charge image depuis une chaîne base64
    """Charge une image depuis une chaîne base64 (dataURL)."""         # Docstring
    try:                                                               # Début du bloc de gestion d'erreur
        if "," in base64_str:                                          # Si préfixe dataURL présent
            base64_str = base64_str.split(",")[1]                      # Garde seulement la partie base64

        missing_padding = len(base64_str) % 4                          # Calcule le padding manquant (multiple de 4)
        if missing_padding:                                            # Si padding nécessaire
            base64_str += '=' * (4 - missing_padding)                  # Ajoute les '=' manquants

        image_data = base64.b64decode(base64_str)                      # Décode base64 → bytes
        image = Image.open(BytesIO(image_data))                        # Ouvre l'image avec PIL (flux mémoire)

        if image.mode != 'RGB':                                        # Si l'image n'est pas en RGB
            image = image.convert('RGB')                               # Convertit en RGB

        return np.array(image)                                         # Convertit PIL → tableau NumPy
    
    except Exception as e:                                             # Capture toute exception
        logger.error(f"[Erreur] Chargement image base64 : {e}")        # Logge l'erreur
        return None                                                    # Retourne None en cas d'échec
def get_detailed_message(distance: float, threshold: float) -> dict: # Analyse la distance  par rapport au seuille et genére un message detailler 
    """
    Génère un message détaillé et compréhensible basé sur la distance mesurée.
    """
    similarity = max(0, (1 - distance) * 100)
    
    # Déterminer le niveau de correspondance
    if distance < 0.25:
        level = "EXCELLENTE"
        level_emoji = "🟢"
    elif distance < 0.35:
        level = "BONNE"
        level_emoji = "🟢"
    elif distance < 0.45:
        level = "ACCEPTABLE"
        level_emoji = "🟡"
    elif distance < 0.60:
        level = "FAIBLE"
        level_emoji = "🟠"
    else:
        level = "TRÈS FAIBLE"
        level_emoji = "🔴"
    
    result = {
        "distance": round(distance, 4),
        "threshold": threshold,
        "similarity_percentage": round(similarity, 1),
        "match_level": level,
        "match_emoji": level_emoji
    }
    
    if distance < threshold:
        result["status"] = "success"
        result["title"] = "✅ Identité vérifiée"
        result["message"] = f"Correspondance {level.lower()} détectée ({similarity:.1f}% de similarité)"
        result["details"] = f"Distance faciale : {distance:.3f} (inférieure au seuil de {threshold})"
        result["action"] = "Vous êtes autorisé(e) à voter."
        
    elif threshold <= distance < threshold + 0.10:
        gap = distance - threshold
        result["status"] = "close_failure"
        result["title"] = "⚠️ Vérification échouée de peu"
        result["message"] = f"Vous êtes à {gap:.3f} du seuil requis (similarité de {similarity:.1f}%)"
        result["details"] = f"Distance mesurée : {distance:.3f} / Seuil : {threshold}"
        result["action"] = "Recommandations pour réussir la vérification :"
        result["tips"] = [
            "✓ Améliorez l'éclairage (lumière douce de face, évitez contre-jour)",
            "✓ Positionnez votre visage bien face à la caméra",
            "✓ Retirez lunettes/casquette si vous ne les portiez pas sur votre photo d'identité",
            "✓ Assurez-vous que la caméra est stable et l'image nette",
            "✓ Réessayez dans 10 secondes"
        ]
        
    elif threshold + 0.10 <= distance < 0.60:
        result["status"] = "moderate_failure"
        result["title"] = "❌ Vérification échouée"
        result["message"] = f"Correspondance insuffisante ({similarity:.1f}% de similarité)"
        result["details"] = f"Distance mesurée : {distance:.3f} (seuil requis : {threshold})"
        result["action"] = "Problèmes possibles :"
        result["tips"] = [
            "🔍 L'éclairage est très différent de votre photo d'identité",
            "🔍 Vous portez des accessoires (lunettes, masque, chapeau) absents sur votre photo",
            "🔍 L'angle ou la position de votre visage diffère trop de la photo",
            "🔍 La qualité de l'image webcam est insuffisante",
            "💡 Conseil : Prenez une nouvelle photo dans les mêmes conditions que votre photo d'identité"
        ]
        
    else:
        result["status"] = "severe_failure"
        result["title"] = "🚫 Visages non correspondants"
        result["message"] = f"Les visages ne correspondent pas ({similarity:.1f}% de similarité seulement)"
        result["details"] = f"Distance mesurée : {distance:.3f} (très supérieure au seuil de {threshold})"
        result["action"] = "Raisons probables :"
        result["tips"] = [
            "⚠️ Vous n'êtes pas la personne enregistrée dans le système",
            "⚠️ La photo d'identité dans la base de données n'est pas la vôtre",
            "⚠️ Changement physique majeur depuis l'enregistrement de votre photo",
            "⚠️ Erreur lors de l'inscription (mauvaise photo associée à votre compte)",
            "📞 Contactez un administrateur pour vérifier/mettre à jour votre photo d'identité"
        ]
    
    return result

@router.post("/verify-face/")# MTCNN (Multi-task Cascaded Convolutional Networks) est le détecteur de visage utilisé dans ces endpoints pour localiser et aligner les visages avant la comparaison par DeepFace.
def verify_face( # Ce code vérifie si la personne sur la webcam correspond à sa photo d'identité
    image: dict,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Vérification faciale avec messages d'erreur détaillés.
    Utilisation de MTCNN (rapide et précis) et seuil à 0.45. #réseau de neurone à convolution # transfome l'image sous forme de vecteur matrice  
    """
    if not current_user.photo or not os.path.exists(current_user.photo):
        raise HTTPException(
            status_code=400,
            detail={
                "error": "NO_PHOTO",
                "title": "❌ Photo manquante",
                "message": "Aucune photo d'identité n'est enregistrée pour votre compte.",
                "action": "Veuillez contacter un administrateur pour ajouter votre photo."
            }
        )

    webcam_img = load_image_from_base64(image['image'])
    if webcam_img is None:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "INVALID_IMAGE",
                "title": "❌ Image invalide",
                "message": "Impossible de lire l'image capturée par votre webcam.",
                "action": "Vérifiez que votre caméra fonctionne et réessayez."
            }
        )

    try:
        user_img = Image.open(current_user.photo).convert('RGB')
        user_array = np.array(user_img)
    except Exception as e:
        logger.error(f"Erreur lecture photo user {current_user.id}: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                "error": "PHOTO_READ_ERROR",
                "title": "❌ Erreur système",
                "message": "Impossible de lire votre photo d'identité dans la base de données.",
                "action": "Erreur technique. Contactez le support."
            }
        )

    # Prétraitement minimal
    webcam_processed = preprocess_image(webcam_img)
    user_processed = preprocess_image(user_array)

    # Comparaison avec MTCNN
    try:
        result = DeepFace.verify( #model mathematique de neurone à revolution 
            img1_path=webcam_processed,
            img2_path=user_processed,
            model_name='Facenet512',
            distance_metric='cosine',
            detector_backend='mtcnn',      # ← remplacé retinaface
            enforce_detection=True,
            align=True,
            normalization='base'
        )
    except ValueError as e:
        error_msg = str(e).lower()
        if 'face could not be detected' in error_msg or 'no face' in error_msg:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "NO_FACE_DETECTED",
                    "title": "👤 Aucun visage détecté",
                    "message": "Le système ne détecte aucun visage sur votre image.",
                    "tips": [
                        "✓ Centrez votre visage dans la caméra",
                        "✓ Améliorez l'éclairage de la pièce",
                        "✓ Retirez masque, écharpe ou tout élément cachant votre visage",
                        "✓ Rapprochez-vous ou éloignez-vous légèrement de la caméra",
                        "✓ Assurez-vous que la caméra est propre"
                    ]
                }
            )
        else:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "DETECTION_ERROR",
                    "title": "❌ Erreur de détection",
                    "message": f"Problème lors de la détection du visage : {str(e)}",
                    "action": "Réessayez avec une meilleure qualité d'image."
                }
            )
    except Exception as e:
        logger.error(f"Erreur DeepFace user {current_user.id}: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500,
            detail={
                "error": "COMPARISON_ERROR",
                "title": "❌ Erreur système",
                "message": "Erreur technique lors de la comparaison faciale.",
                "action": "Réessayez. Si le problème persiste, contactez le support."
            }
        )

    THRESHOLD = 0.45   # seuil augmenté pour plus de tolérance (à ajuster selon tests)
    distance = float(result['distance'])
    # On ignore le champ 'verified' de DeepFace car son seuil interne peut différer
    is_same_person = distance < THRESHOLD

    detailed_info = get_detailed_message(distance, THRESHOLD)
    user_identifier = get_user_identifier(current_user)
    
    logger.info(f"""
    ═══════════════════════════════════════
    VÉRIFICATION FACIALE
    ═══════════════════════════════════════
    👤 Utilisateur    : {user_identifier} (ID: {current_user.id})
    📏 Distance       : {distance:.4f}
    🎯 Seuil          : {THRESHOLD}
    📊 Similarité     : {detailed_info['similarity_percentage']:.1f}%
    🔍 Niveau         : {detailed_info['match_level']}
    ✅ Résultat       : {'ACCEPTÉ ✓' if is_same_person else 'REJETÉ ✗'}
    ═══════════════════════════════════════
    """)

    if is_same_person:
        return {
            "verified": True,
            **detailed_info,
            "user": {
                "identifier": user_identifier,
                "id": current_user.id,
                "name": getattr(current_user, 'name', None)
            }
        }
    else:
        return {
            "verified": False,
            **detailed_info
        }

@router.post("/verify-face-enhanced/")
def verify_face_enhanced(
    image: dict,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Version améliorée avec vérification de qualité d'image.
    """
    if not current_user.photo or not os.path.exists(current_user.photo):
        raise HTTPException(
            status_code=400,
            detail={
                "error": "NO_PHOTO",
                "title": "❌ Photo manquante",
                "message": "Aucune photo d'identité enregistrée."
            }
        )

    webcam_img = load_image_from_base64(image['image'])
    if webcam_img is None:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "INVALID_IMAGE",
                "title": "❌ Image invalide",
                "message": "Impossible de lire l'image webcam."
            }
        )

    try:
        user_img = Image.open(current_user.photo).convert('RGB')
        user_array = np.array(user_img)
    except Exception:
        raise HTTPException(
            status_code=500,
            detail={
                "error": "PHOTO_ERROR",
                "title": "❌ Erreur système",
                "message": "Impossible de lire votre photo d'identité."
            }
        )

    # Vérification qualité d'image
    gray = cv2.cvtColor(webcam_img, cv2.COLOR_RGB2GRAY)
    brightness = float(np.mean(gray))
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    sharpness = float(laplacian.var())

    quality_issues = []
    
    if brightness < 40:
        quality_issues.append({
            "type": "too_dark",
            "emoji": "🌑",
            "message": "Image trop sombre",
            "recommendation": "Ajoutez de la lumière ou déplacez-vous près d'une fenêtre"
        })
    
    if brightness > 220:
        quality_issues.append({
            "type": "too_bright",
            "emoji": "☀️",
            "message": "Image surexposée (trop de lumière)",
            "recommendation": "Éloignez-vous de la source lumineuse directe"
        })
    
    if sharpness < 100:
        quality_issues.append({
            "type": "blurry",
            "emoji": "🌫️",
            "message": "Image floue",
            "recommendation": "Nettoyez la caméra et restez immobile lors de la capture"
        })

    if quality_issues:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "POOR_QUALITY",
                "title": "⚠️ Qualité d'image insuffisante",
                "message": f"{len(quality_issues)} problème(s) détecté(s)",
                "quality_metrics": {
                    "brightness": round(brightness, 1),
                    "brightness_optimal": "40-220",
                    "sharpness": round(sharpness, 1),
                    "sharpness_minimum": 100
                },
                "issues": quality_issues,
                "action": "Améliorez les conditions de prise de vue et réessayez."
            }
        )

    # Prétraitement minimal
    webcam_processed = preprocess_image(webcam_img)
    user_processed = preprocess_image(user_array)

    try:
        result = DeepFace.verify(
            img1_path=webcam_processed,
            img2_path=user_processed,
            model_name='Facenet512',
            distance_metric='cosine',
            detector_backend='mtcnn',
            enforce_detection=True,
            align=True,
            normalization='base'
        )
    except ValueError as e:
        error_msg = str(e).lower()
        if 'face could not be detected' in error_msg or 'no face' in error_msg:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "NO_FACE_DETECTED",
                    "title": "👤 Aucun visage détecté",
                    "message": "Aucun visage visible (qualité d'image OK)",
                    "tips": [
                        "✓ Centrez votre visage",
                        "✓ Retirez masque/écharpe",
                        "✓ Ajustez l'angle de la caméra"
                    ]
                }
            )
        else:
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "DETECTION_ERROR",
                    "message": str(e)
                }
            )
    except Exception as e:
        logger.error(f"Erreur: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500,
            detail={
                "error": "SYSTEM_ERROR",
                "title": "❌ Erreur technique",
                "message": "Erreur lors de la comparaison."
            }
        )

    THRESHOLD = 0.30   # seuil plus tolérant pour enhanced
    distance = float(result['distance'])
    is_same_person = distance < THRESHOLD   # sans 'verified'

    detailed_info = get_detailed_message(distance, THRESHOLD)
    detailed_info["quality_check"] = {
        "brightness": round(brightness, 1),
        "sharpness": round(sharpness, 1),
        "passed": True
    }

    user_identifier = get_user_identifier(current_user)

    logger.info(f"""
    ═══════════════════════════════════════
    VÉRIFICATION ENHANCED
    ═══════════════════════════════════════
    👤 User          : {user_identifier} (ID: {current_user.id})
    📏 Distance      : {distance:.4f}
    📊 Similarité    : {detailed_info['similarity_percentage']:.1f}%
    💡 Luminosité    : {brightness:.1f}
    🔍 Netteté       : {sharpness:.1f}
    ✅ Résultat      : {'ACCEPTÉ ✓' if is_same_person else 'REJETÉ ✗'}
    ═══════════════════════════════════════
    """)

    if is_same_person:
        return {
            "verified": True,
            **detailed_info,
            "user": {
                "identifier": user_identifier,
                "id": current_user.id
            }
        }
    else:
        return {
            "verified": False,
            **detailed_info
        }

@router.post("/verify-face-multi/")
def verify_face_multi_model(
    image: dict,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Vérification multi-modèles avec MTCNN et seuils adaptés.
    """
    if not current_user.photo or not os.path.exists(current_user.photo):
        raise HTTPException(status_code=400, detail="Photo manquante.")

    webcam_img = load_image_from_base64(image['image'])
    if webcam_img is None:
        raise HTTPException(status_code=400, detail="Image invalide.")

    try:
        user_img = Image.open(current_user.photo).convert('RGB')
        user_array = np.array(user_img)
    except Exception:
        raise HTTPException(status_code=400, detail="Erreur photo profil.")

    webcam_processed = preprocess_image(webcam_img)
    user_processed = preprocess_image(user_array)

    # Configuration des modèles avec seuils plus tolérants
    models_config = [
        {'name': 'Facenet512', 'threshold': 0.45},
        {'name': 'VGG-Face', 'threshold': 0.50},
        {'name': 'ArcFace', 'threshold': 0.50}
    ]

    results = []
    votes_success = 0

    for model_cfg in models_config:
        try:
            result = DeepFace.verify(
                img1_path=webcam_processed,
                img2_path=user_processed,
                model_name=model_cfg['name'],
                distance_metric='cosine',
                detector_backend='mtcnn',   # ← remplacé
                enforce_detection=True,
                align=True
            )

            distance = float(result['distance'])
            is_verified = distance < model_cfg['threshold']
            similarity = max(0, (1 - distance) * 100)

            results.append({
                'model': model_cfg['name'],
                'distance': round(distance, 4),
                'threshold': model_cfg['threshold'],
                'similarity': round(similarity, 1),
                'verified': is_verified,
                'status': '✅ VALIDÉ' if is_verified else '❌ REJETÉ',
                'emoji': '🟢' if is_verified else '🔴'
            })

            if is_verified:
                votes_success += 1

        except Exception as e:
            logger.error(f"Erreur {model_cfg['name']}: {e}")
            results.append({
                'model': model_cfg['name'],
                'error': str(e),
                'verified': False,
                'status': '⚠️ ERREUR',
                'emoji': '⚠️'
            })

    required = 2
    final_verified = votes_success >= required

    user_identifier = get_user_identifier(current_user)

    logger.info(f"""
    ═══════════════════════════════════════
    VÉRIFICATION MULTI-MODÈLES
    ═══════════════════════════════════════
    👤 User          : {user_identifier} (ID: {current_user.id})
    ✅ Votes succès  : {votes_success}/{len(models_config)}
    📊 Requis        : {required}
    🎯 Résultat      : {'ACCEPTÉ ✓' if final_verified else 'REJETÉ ✗'}
    ═══════════════════════════════════════
    """)

    response = {
        "verified": final_verified,
        "votes_success": votes_success,
        "votes_required": required,
        "total_models": len(models_config),
        "models_results": results,
        "title": f"{'✅ Vérification réussie' if final_verified else '❌ Vérification échouée'}",
        "message": f"{votes_success}/{len(models_config)} modèles ont validé votre identité",
        "details": f"Minimum requis : {required} modèles",
        "user": {
            "identifier": user_identifier,
            "id": current_user.id
        }
    }

    if not final_verified:
        response["tips"] = [
            "💡 Améliorez l'éclairage",
            "💡 Positionnez-vous face caméra",
            "💡 Retirez accessoires non présents sur photo",
            "📞 Contactez admin si problème persiste"
        ]

    return response