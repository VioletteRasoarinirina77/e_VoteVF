import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import {
    Avatar,
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    Stack,
    FormControl,
    RadioGroup,
    FormControlLabel,
    Radio,
    Alert,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
} from "@mui/material";
import HowToVoteIcon from "@mui/icons-material/HowToVote";
import ShieldIcon from "@mui/icons-material/Shield";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import BarChartIcon from "@mui/icons-material/BarChart";
import { useNavigate } from "react-router-dom";

// ----------------------------------------------------------------------
// Fonction utilitaire pour formater les erreurs
// ----------------------------------------------------------------------
const formatErrorMessage = (error) => {
    if (!error) return '';

    if (typeof error === 'string') return error;

    // Si c'est un objet d'erreur structuré de l'API
    if (error.response?.data) {
        const data = error.response.data;

        // Si c'est un objet avec title et message (format de votre API)
        if (typeof data === 'object') {
            if (data.title && data.message) {
                return `${data.title}\n${data.message}${data.action ? '\n' + data.action : ''}`;
            }
            if (data.detail) {
                if (typeof data.detail === 'object') {
                    return data.detail.title ? `${data.detail.title}: ${data.detail.message}` : JSON.stringify(data.detail);
                }
                return String(data.detail);
            }
            return data.message || data.error || JSON.stringify(data);
        }
        if (typeof data === 'string') return data;
    }

    if (error.message) return error.message;

    try {
        return JSON.stringify(error);
    } catch {
        return 'Erreur inconnue';
    }
};

// Fonction pour extraire un message lisible depuis la réponse d'erreur de l'API
const extractReadableErrorMessage = (errorData) => {
    if (!errorData) return 'Erreur inconnue';

    // Si c'est un objet avec la structure de votre API
    if (typeof errorData === 'object') {
        // Format structuré avec title, message, action
        if (errorData.title && errorData.message) {
            let message = `${errorData.title}\n${errorData.message}`;
            if (errorData.action) {
                message += `\n${errorData.action}`;
            }
            if (errorData.tips && Array.isArray(errorData.tips)) {
                message += '\n\nConseils :\n' + errorData.tips.map(tip => `• ${tip}`).join('\n');
            }
            return message;
        }

        // Format avec detail qui est un objet
        if (errorData.detail && typeof errorData.detail === 'object') {
            return extractReadableErrorMessage(errorData.detail);
        }

        // Format simple
        return errorData.message || errorData.error || JSON.stringify(errorData);
    }

    return String(errorData);
};

// ----------------------------------------------------------------------
// Constantes et fonctions utilitaires
// ----------------------------------------------------------------------
const API_URL = "http://127.0.0.1:8000";
const getToken = () => localStorage.getItem("token");

// Extraction sécurisée du nom de fichier depuis un chemin
const extractFilename = (filePath) => {
    if (!filePath || typeof filePath !== "string" || filePath === "string") return null;
    return filePath.split(/[/\\]/).pop();
};

// Construction de l'URL complète de l'image d'un candidat
const getCandidateImageUrl = (candidat) => {
    const filename = extractFilename(candidat.image_path);
    return filename ? `${API_URL}/candidats/images/${filename}` : undefined;
};

// ----------------------------------------------------------------------
// Hook personnalisé : Gestion des élections actives
// ----------------------------------------------------------------------
const useElections = () => {
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchElections = async () => {
            const token = getToken();
            if (!token) {
                setError("Vous devez être connecté.");
                setLoading(false);
                return;
            }

            try {
                // Récupération des élections actives
                const electionsRes = await axios.get(`${API_URL}/elections/active`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                // Pour chaque élection, récupération des candidats
                const electionsWithCandidates = await Promise.all(
                    electionsRes.data.map(async (election) => {
                        const candidatesRes = await axios.get(
                            `${API_URL}/elections/${election.election_id}/candidats/`,
                            { headers: { Authorization: `Bearer ${token}` } }
                        );
                        return { ...election, candidats: candidatesRes.data };
                    })
                );

                setElections(electionsWithCandidates);
                setError(null);
            } catch (err) {
                console.error(err);
                let message = "Impossible de récupérer les élections.";

                if (err.response?.data?.detail) {
                    const detail = err.response.data.detail;
                    message = Array.isArray(detail)
                        ? detail.map(d => d.msg).join(", ")
                        : extractReadableErrorMessage(detail);
                } else {
                    message = formatErrorMessage(err);
                }

                setError(message);
                if (err.response?.status === 404) setElections([]);
            } finally {
                setLoading(false);
            }
        };

        fetchElections();
    }, []);

    return { elections, loading, error };
};

// ----------------------------------------------------------------------
// Hook personnalisé : Décompte du temps restant
// ----------------------------------------------------------------------
const useCountdown = (endDate) => {
    const [timeRemaining, setTimeRemaining] = useState("");

    useEffect(() => {
        if (!endDate) {
            setTimeRemaining("N/A");
            return;
        }

        const calculate = () => {
            const end = new Date(endDate);
            const now = new Date();
            const diffMs = end - now;

            if (diffMs <= 0) return "Terminée";

            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            const diffHrs = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);

            if (diffDays > 0) return `${diffDays}j ${diffHrs}h ${diffMins}m`;
            if (diffHrs > 0) return `${diffHrs}h ${diffMins}m ${diffSecs}s`;
            return `${diffMins}m ${diffSecs}s`;
        };

        setTimeRemaining(calculate());
        const interval = setInterval(() => setTimeRemaining(calculate()), 1000);
        return () => clearInterval(interval);
    }, [endDate]);

    return timeRemaining;
};

// ----------------------------------------------------------------------
// Hook personnalisé : Accès à la webcam
// ----------------------------------------------------------------------
const useWebcam = (enabled) => {
    const videoRef = useRef(null);
    const [webcamAllowed, setWebcamAllowed] = useState(false);
    const [webcamError, setWebcamError] = useState(null);

    useEffect(() => {
        let stream = null;

        const startWebcam = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setWebcamAllowed(true);
                setWebcamError(null);
            } catch (err) {
                console.error(err);
                setWebcamError("Accès à la webcam refusé. Veuillez autoriser l'accès pour vérifier votre identité.");
                setWebcamAllowed(false);
            }
        };

        if (enabled) {
            startWebcam();
        }

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
            setWebcamAllowed(false);
        };
    }, [enabled]);

    return { videoRef, webcamAllowed, webcamError };
};

// ----------------------------------------------------------------------
// Hook personnalisé : Vérification faciale (CORRIGÉ)
// ----------------------------------------------------------------------
const useFaceVerification = (videoRef) => {
    const [isVerified, setIsVerified] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [distance, setDistance] = useState(null);
    const [error, setError] = useState(null);
    const [detailedError, setDetailedError] = useState(null);

    const captureAndVerify = useCallback(async () => {
        console.log("🔍 Début de la vérification...");
        setVerifying(true);
        setError(null);
        setDetailedError(null);
        setDistance(null);

        // NE PAS réinitialiser isVerified ici pour éviter de perdre l'état
        // setIsVerified(false);  // ← À NE PAS FAIRE

        try {
            // Petite pause pour la stabilité
            await new Promise(resolve => setTimeout(resolve, 300));

            if (!videoRef.current || !videoRef.current.videoWidth || !videoRef.current.videoHeight) {
                throw new Error("La webcam n'est pas prête. Réessayez.");
            }

            // Capture de l'image depuis la vidéo
            const canvas = document.createElement("canvas");
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext("2d");
            ctx.filter = "contrast(1.2) brightness(1.1)";
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = canvas.toDataURL("image/jpeg", 0.9);

            // Appel API
            const token = getToken();
            console.log("📤 Envoi de la requête à l'API...");

            const response = await axios.post(
                `${API_URL}/verify/verify-face/`,
                { image: imageData },
                {
                    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                    timeout: 30000,
                }
            );

            console.log("📥 Réponse de l'API :", response.data);

            // Vérifier différents formats de réponse possibles
            if (response.data.verified === true) {
                console.log("✅ Vérification réussie !");
                setIsVerified(true);
                setDistance(response.data.distance ?? null);
                console.log("🏁 isVerified va passer à true");
            } else {
                console.log("❌ Vérification échouée - verified =", response.data.verified);
                setIsVerified(false);
                setDistance(response.data.distance ?? null);

                if (response.data.title) {
                    setDetailedError(response.data);
                } else {
                    setError(response.data.error || "Échec de vérification.");
                }
            }
        } catch (err) {
            console.error("💥 Erreur lors de la vérification :", err);

            if (err.response?.data && typeof err.response.data === 'object') {
                console.log("📋 Détails de l'erreur API :", err.response.data);
                if (err.response.data.title) {
                    setDetailedError(err.response.data);
                } else {
                    setError(extractReadableErrorMessage(err.response.data));
                }
            } else {
                setError(formatErrorMessage(err));
            }

            setIsVerified(false);
        } finally {
            console.log("🏁 Fin de la vérification");
            setVerifying(false);
        }
    }, [videoRef]);

    // Surveiller les changements de isVerified
    useEffect(() => {
        console.log("🔄 isVerified a changé :", isVerified);
    }, [isVerified]);

    return { isVerified, verifying, distance, error, detailedError, captureAndVerify };
};

// ----------------------------------------------------------------------
// Composant d'affichage d'erreur détaillée
// ----------------------------------------------------------------------
const DetailedErrorAlert = ({ error }) => {
    if (!error) return null;

    // Si c'est un objet avec title, message, etc.
    if (typeof error === 'object' && error.title) {
        return (
            <Alert severity="error" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                <Typography variant="subtitle2" fontWeight="bold">
                    {error.title}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {error.message}
                </Typography>
                {error.action && (
                    <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                        {error.action}
                    </Typography>
                )}
                {error.tips && Array.isArray(error.tips) && (
                    <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" fontWeight="bold">
                            Conseils :
                        </Typography>
                        <ul style={{ margin: '4px 0 0 0', paddingLeft: '20px' }}>
                            {error.tips.map((tip, index) => (
                                <li key={index}>
                                    <Typography variant="caption">{tip}</Typography>
                                </li>
                            ))}
                        </ul>
                    </Box>
                )}
                {error.quality_metrics && (
                    <Box sx={{ mt: 1, fontSize: '0.75rem' }}>
                        <Typography variant="caption" fontWeight="bold">
                            Métriques de qualité :
                        </Typography>
                        <Typography variant="caption" display="block">
                            Luminosité: {error.quality_metrics.brightness} (optimal: {error.quality_metrics.brightness_optimal})
                        </Typography>
                        <Typography variant="caption" display="block">
                            Netteté: {error.quality_metrics.sharpness} (minimum: {error.quality_metrics.sharpness_minimum})
                        </Typography>
                    </Box>
                )}
                {error.issues && Array.isArray(error.issues) && (
                    <Box sx={{ mt: 1 }}>
                        {error.issues.map((issue, index) => (
                            <Typography key={index} variant="caption" display="block">
                                {issue.emoji} {issue.message} - {issue.recommendation}
                            </Typography>
                        ))}
                    </Box>
                )}
            </Alert>
        );
    }

    // Si c'est une chaîne simple
    if (typeof error === 'string') {
        return (
            <Alert severity="error" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                {error}
            </Alert>
        );
    }

    // Fallback
    return (
        <Alert severity="error" sx={{ mt: 1 }}>
            {JSON.stringify(error)}
        </Alert>
    );
};

// ----------------------------------------------------------------------
// Sous-composant : Panneau de vérification faciale
// ----------------------------------------------------------------------
const VerificationPanel = ({ videoRef, webcamAllowed, isVerified, verifying, onVerify, error, detailedError }) => {
    return (
        <Box sx={{ textAlign: "center", mb: 3 }}>
            <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                width="100%"
                height="auto"
                style={{
                    maxWidth: 300,
                    border: "2px solid #1976d2",
                    borderRadius: 8,
                    marginBottom: 10,
                    backgroundColor: "#f5f5f5",
                }}
            />
            <Button
                variant="outlined"
                color="secondary"
                onClick={onVerify}
                disabled={verifying || !webcamAllowed}
                sx={{ mb: 1 }}
            >
                {verifying ? <CircularProgress size={24} /> : "Vérifier mon identité"}
            </Button>
            {isVerified && (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", color: "success.main" }}>
                    <CheckCircleIcon sx={{ mr: 0.5 }} />
                    <Typography variant="body2">Visage vérifié avec succès</Typography>
                </Box>
            )}
            {detailedError && <DetailedErrorAlert error={detailedError} />}
            {error && !detailedError && (
                <Alert severity="error" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                    {error}
                </Alert>
            )}
        </Box>
    );
};

// ----------------------------------------------------------------------
// Sous-composant : Élément d'élection (carte)
// ----------------------------------------------------------------------
const ElectionItem = ({ election, selectedElectionId, selectedChoice, onSelectCandidate }) => {
    const timeRemaining = useCountdown(election.date_fin);

    return (
        <Box sx={{ border: "1px solid #e0e0e0", borderRadius: 2, p: 2, background: "rgba(245, 245, 245, 0.5)" }}>
            <Typography variant="h6" gutterBottom>{election.titre}</Typography>
            <Typography variant="subtitle2" color="success.main" gutterBottom>● Active</Typography>

            <Card sx={{ mb: 2, background: "#f3e8ff" }}>
                <CardContent sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <BarChartIcon sx={{ color: "#8B5CF6" }} />
                    <Typography sx={{ fontWeight: 600 }}>
                        Temps restant : {timeRemaining}
                    </Typography>
                </CardContent>
            </Card>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Période de vote : du {new Date(election.date_debut).toLocaleDateString()} au {new Date(election.date_fin).toLocaleDateString()}
            </Typography>

            <FormControl component="fieldset" fullWidth>
                <RadioGroup
                    value={election.election_id === selectedElectionId ? selectedChoice : ""}
                    onChange={(e) => onSelectCandidate(election.election_id, Number(e.target.value))}
                >
                    {election.candidats.map((candidat) => (
                        <FormControlLabel
                            key={candidat.candidat_id}
                            value={candidat.candidat_id}
                            control={<Radio />}
                            label={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                    <Avatar
                                        src={getCandidateImageUrl(candidat)}
                                        alt={`${candidat.prenom} ${candidat.nom}`}
                                        sx={{ width: 40, height: 40 }}
                                    />
                                    <Typography sx={{ fontWeight: 500 }}>
                                        {candidat.prenom} {candidat.nom}
                                    </Typography>
                                </Box>
                            }
                            sx={{ mb: 1, p: 1, borderRadius: 1, "&:hover": { backgroundColor: "rgba(25, 118, 210, 0.08)" } }}
                        />
                    ))}
                </RadioGroup>
            </FormControl>
        </Box>
    );
};

// ----------------------------------------------------------------------
// Composant principal
// ----------------------------------------------------------------------
export default function Vote() {
    const navigate = useNavigate();
    const { elections, loading: electionsLoading, error: electionsError } = useElections();

    const { videoRef, webcamAllowed, webcamError } = useWebcam(elections.length > 0);
    const {
        isVerified,
        verifying,
        distance,
        error: verificationError,
        detailedError: verificationDetailedError,
        captureAndVerify,
    } = useFaceVerification(videoRef);

    const [selectedElectionId, setSelectedElectionId] = useState(null);
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [voteError, setVoteError] = useState(null);
    const [voteSuccess, setVoteSuccess] = useState(false);
    const [successDialogOpen, setSuccessDialogOpen] = useState(false);

    // Effet pour surveiller les changements de isVerified
    useEffect(() => {
        console.log("📊 [Composant principal] isVerified =", isVerified);
    }, [isVerified]);

    // Sélection d'un candidat
    const handleSelectCandidate = (electionId, candidateId) => {
        setSelectedElectionId(electionId);
        setSelectedChoice(candidateId);
    };

    // Soumission du vote
    const handleSubmit = async (e) => {
        e.preventDefault();
        setVoteError(null);

        if (!selectedElectionId || !selectedChoice) {
            setVoteError("Veuillez sélectionner un candidat.");
            return;
        }
        if (!isVerified) {
            setVoteError("Veuillez vérifier votre visage avant de voter.");
            return;
        }

        try {
            const token = getToken();
            await axios.post(
                `${API_URL}/votes/`,
                {
                    election_id: selectedElectionId,
                    candidat_id: selectedChoice,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setVoteSuccess(true);
            setSuccessDialogOpen(true);
        } catch (err) {
            console.error(err);
            setVoteError(formatErrorMessage(err));
        }
    };

    // Fermeture du dialogue de succès
    const handleSuccessDialogClose = () => {
        setSuccessDialogOpen(false);
        setSelectedElectionId(null);
        setSelectedChoice(null);
        navigate("/login");
    };

    // Formatage des erreurs pour l'affichage
    const formattedElectionsError = electionsError ? extractReadableErrorMessage(electionsError) : null;
    const formattedWebcamError = webcamError ? formatErrorMessage(webcamError) : null;
    const formattedVoteError = voteError ? formatErrorMessage(voteError) : null;

    // Affichage des erreurs combinées (élections, webcam, vérification, vote)
    const globalError = formattedElectionsError || formattedWebcamError || formattedVoteError;

    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-start",
                background: "rgba(25, 118, 210, 0.8)",
                p: 3,
            }}
        >
            <Card
                sx={{
                    maxWidth: 600,
                    width: "100%",
                    p: 3,
                    boxShadow: 5,
                    borderRadius: 2,
                    background: "rgba(255, 255, 255, 0.95)",
                }}
            >
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
                    <ShieldIcon fontSize="large" sx={{ color: "primary.main", mb: 1 }} />
                    <Typography variant="h5" fontWeight="bold" textAlign="center">
                        Élections en cours
                    </Typography>
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1 }}>
                        Sélectionnez votre candidat préféré et vérifiez votre identité pour voter.
                    </Typography>
                </Box>

                <CardContent>
                    {/* Messages d'erreur globaux */}
                    {globalError && (
                        <Alert
                            severity="error"
                            sx={{ mb: 2, whiteSpace: 'pre-line' }}
                            onClose={() => setVoteError(null)}
                        >
                            {globalError}
                        </Alert>
                    )}

                    {/* Distance de debug */}
                    {distance !== null && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                            Distance faciale : {distance.toFixed(4)}
                        </Alert>
                    )}

                    {/* Indicateur d'état de vérification */}
                    <Alert
                        severity={isVerified ? "success" : "info"}
                        sx={{ mb: 2 }}
                        icon={isVerified ? <CheckCircleIcon /> : <ShieldIcon />}
                    >
                        <Typography variant="body2">
                            <strong>État de vérification :</strong> {isVerified ? "✅ Visage vérifié" : "⏳ En attente de vérification"}
                        </Typography>
                        {!isVerified && !verifying && (
                            <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                                Cliquez sur "Vérifier mon identité" pour commencer
                            </Typography>
                        )}
                    </Alert>

                    {/* Écran de chargement des élections */}
                    {electionsLoading && (
                        <Box sx={{ display: "flex", justifyContent: "center", my: 4 }}>
                            <CircularProgress />
                        </Box>
                    )}

                    {/* Contenu principal */}
                    {!electionsLoading && elections.length > 0 && (
                        <>
                            <VerificationPanel
                                videoRef={videoRef}
                                webcamAllowed={webcamAllowed}
                                isVerified={isVerified}
                                verifying={verifying}
                                onVerify={captureAndVerify}
                                error={verificationError}
                                detailedError={verificationDetailedError}
                            />

                            <Stack spacing={4} component="form" onSubmit={handleSubmit}>
                                {elections.map((election) => (
                                    <ElectionItem
                                        key={election.election_id}
                                        election={election}
                                        selectedElectionId={selectedElectionId}
                                        selectedChoice={selectedChoice}
                                        onSelectCandidate={handleSelectCandidate}
                                    />
                                ))}

                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="primary"
                                    startIcon={<HowToVoteIcon />}
                                    fullWidth
                                    disabled={!isVerified}
                                    size="large"
                                    sx={{
                                        py: 1.5,
                                        opacity: !isVerified ? 0.5 : 1,
                                        transition: 'opacity 0.3s'
                                    }}
                                >
                                    Voter
                                </Button>

                                {/* Bouton de test temporaire (à supprimer en production) */}
                                <Button
                                    variant="outlined"
                                    color="warning"
                                    fullWidth
                                    onClick={() => {
                                        console.log("🔧 Test: Forçage de isVerified à true");
                                        // Note: Ceci est juste pour tester, normalement c'est l'API qui doit mettre isVerified à true
                                        // Utilisez setIsVerified(true) uniquement si vous voulez tester le comportement du bouton
                                        // setIsVerified(true);
                                    }}
                                    sx={{ mt: 1 }}
                                >
                                    🔧 TEST: Simuler vérification réussie
                                </Button>
                            </Stack>
                        </>
                    )}

                    {/* Aucune élection active */}
                    {!electionsLoading && elections.length === 0 && (
                        <Typography variant="body1" color="text.secondary" textAlign="center">
                            Aucune élection active aujourd'hui.
                        </Typography>
                    )}
                </CardContent>
            </Card>

            {/* Dialogue de succès */}
            <Dialog open={successDialogOpen} onClose={handleSuccessDialogClose}>
                <DialogTitle sx={{ textAlign: "center" }}>
                    <CheckCircleIcon color="success" sx={{ fontSize: 48, mb: 1 }} />
                    <Typography variant="h6">Vote enregistré avec succès !</Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography textAlign="center">
                        Votre vote a été enregistré. Vous allez être redirigé vers la page de connexion.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
                    <Button onClick={handleSuccessDialogClose} variant="contained" color="primary" autoFocus>
                        OK
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}