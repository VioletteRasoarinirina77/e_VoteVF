// src/components/Register.js 
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
// MUI imports
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Stack,
    Alert,
    Select,
    MenuItem,
    InputLabel,
    FormControl,
    Avatar,
    Grid,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    InputAdornment
} from "@mui/material";
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import QrCodeIcon from '@mui/icons-material/QrCode';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PrintIcon from '@mui/icons-material/Print';
import PersonIcon from '@mui/icons-material/Person';
import BadgeIcon from '@mui/icons-material/Badge';
import CakeIcon from '@mui/icons-material/Cake';
import HomeIcon from '@mui/icons-material/Home';
import WorkIcon from '@mui/icons-material/Work';
import PhoneIcon from '@mui/icons-material/Phone';

export default function Register() {
    // Valeurs par défaut pour gagner du temps lors des tests/développement
    const DEFAULT_FORM_VALUES = {
        nom: "Martin",
        prenom: "Sophie",
        cin: "123456789012",
        dateNaissance: "1995-06-15",
        adresse: "15 Avenue de la République, 75011 Paris",
        profession: "Ingénieure",
        telephone: "0612345678",
        role: "electeur"
    };

    const [formData, setFormData] = useState(DEFAULT_FORM_VALUES);
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [voteToken, setVoteToken] = useState(null);
    const [showTokenDialog, setShowTokenDialog] = useState(false);
    const [userPhoto, setUserPhoto] = useState(null);

    // URL de ton backend FastAPI
    const API_URL = "http://127.0.0.1:8000";
    const api = axios.create({ baseURL: API_URL });

    const navigate = useNavigate();

    const handleInputChange = (field) => (e) => {
        setFormData(prev => ({
            ...prev,
            [field]: e.target.value
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const validateForm = () => {
        const requiredFields = ['nom', 'prenom', 'cin', 'dateNaissance', 'adresse', 'profession', 'telephone'];
        for (let field of requiredFields) {
            if (!formData[field]) {
                setError(`Le champ ${field} est obligatoire`);
                return false;
            }
        }

        if (formData.cin.length !== 12 || !/^\d{12}$/.test(formData.cin)) {
            setError("Le CIN doit contenir exactement 12 chiffres");
            return false;
        }

        if (!/^\d{10}$/.test(formData.telephone)) {
            setError("Le numéro de téléphone doit contenir 10 chiffres");
            return false;
        }

        const birthDate = new Date(formData.dateNaissance);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        if (age < 18) {
            setError("Vous devez avoir au moins 18 ans pour vous inscrire");
            return false;
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (!validateForm()) return;

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('nom', formData.nom);
            formDataToSend.append('prenom', formData.prenom);
            formDataToSend.append('cin', formData.cin);
            formDataToSend.append('dateNaissance', formData.dateNaissance);
            formDataToSend.append('adresse', formData.adresse);
            formDataToSend.append('profession', formData.profession);
            formDataToSend.append('telephone', formData.telephone);
            formDataToSend.append('role', formData.role);

            if (image) {
                formDataToSend.append('image', image);
            }

            const response = await api.post("/users/", formDataToSend, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const backendUsername = response.data.username;
            const backendPassword = response.data.password;
            const voteToken = response.data.voteToken;

            setVoteToken({
                token: voteToken,
                username: backendUsername,
                password: backendPassword,
                nom: formData.nom,
                prenom: formData.prenom
            });

            setUserPhoto(imagePreview);
            setShowTokenDialog(true);

            // Réinitialiser le formulaire avec les valeurs par défaut
            setFormData(DEFAULT_FORM_VALUES);
            setImage(null);
            setImagePreview(null);

            // Redirection après 5 secondes
            setTimeout(() => {
                navigate("/login");
            }, 7000);

        } catch (err) {
            const msg = err.response?.data?.detail || err.response?.data || "Erreur lors de l'inscription";
            setError(msg);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
    };

    const printVoteCard = () => {
        // Créer une image en utilisant l'URL base64 avec une taille plus grande
        const imageForPrint = userPhoto
            ? `<img src="${userPhoto}" style="width: 120px; height: 120px; border-radius: 8px; object-fit: cover; border: 3px solid #1976d2; box-shadow: 0 4px 8px rgba(0,0,0,0.1);" />`
            : '<div style="width: 120px; height: 120px; border: 3px dashed #ccc; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #999; font-size: 12px; background: #f5f5f5;">Aucune photo</div>';

        const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Carte de Vote Électronique</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    min-height: 100vh;
                    margin: 0;
                    padding: 20px;
                    background: #f0f2f5;
                }
                .vote-card {
                    max-width: 700px;
                    width: 100%;
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                    border: 1px solid #e0e0e0;
                }
                .card-header {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 25px;
                    text-align: center;
                }
                .card-header h1 {
                    margin: 0;
                    font-size: 26px;
                    font-weight: 800;
                    text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
                }
                .card-header p {
                    margin: 8px 0 0;
                    opacity: 0.9;
                    font-size: 14px;
                }
                .card-body {
                    padding: 30px;
                }
                .info-section {
                    display: flex;
                    gap: 30px;
                    flex-wrap: wrap;
                }
                .info-box {
                    flex: 2;
                    min-width: 350px;
                }
                .photo-box {
                    flex: 1;
                    min-width: 150px;
                    text-align: center;
                }
                .photo-box p {
                    margin: 0 0 15px;
                    color: #666;
                    font-size: 16px;
                    font-weight: 500;
                }
                .credentials {
                    background: #f5f5f5;
                    padding: 20px;
                    border-radius: 12px;
                    margin-bottom: 20px;
                }
                .credentials p {
                    margin: 12px 0;
                    font-size: 16px;
                }
                .credentials strong {
                    color: #333;
                    min-width: 120px;
                    display: inline-block;
                }
                .token-box {
                    background: #e3f2fd;
                    padding: 20px;
                    border-radius: 12px;
                    border: 2px solid #1976d2;
                }
                .token-box h3 {
                    color: #1976d2;
                    margin: 0 0 15px;
                    font-size: 18px;
                }
                .token-value {
                    font-family: monospace;
                    font-size: 16px;
                    font-weight: bold;
                    word-break: break-all;
                    padding: 15px;
                    background: white;
                    border: 1px solid #1976d2;
                    border-radius: 8px;
                    letter-spacing: 1px;
                }
                .warning {
                    margin-top: 20px;
                    padding: 15px;
                    background: #fff3cd;
                    border: 1px solid #ffeeba;
                    border-radius: 8px;
                    color: #856404;
                    font-size: 14px;
                }
                .warning strong {
                    color: #856404;
                }
                @media print {
                    body {
                        background: white;
                        padding: 0;
                    }
                    .vote-card {
                        box-shadow: none;
                        border: 2px solid #1976d2;
                    }
                }
            </style>
        </head>
        <body>
            <div class="vote-card">
                <div class="card-header">
                    <h1> CARTE DE VOTE ÉLECTRONIQUE</h1>
                    <p> Vote Sécurisé</p>
                </div>
                <div class="card-body">
                    <div class="info-section">
                        <div class="info-box">
                            <div class="credentials">
                                <p><strong>Nom:</strong> ${voteToken.nom}</p>
                                <p><strong>Prénom:</strong> ${voteToken.prenom}</p>
                                <p><strong>Identifiant:</strong> ${voteToken.username}</p>
                                <p><strong>Mot de passe:</strong> ${voteToken.password}</p>
                            </div>
                            
                            <div class="token-box">
                                <h3>🔑 JETON DE VOTE (Usage Unique)</h3>
                                <div class="token-value">
                                    ${voteToken.token}
                                </div>
                            </div>
                            
                            <div class="warning">
                                <strong>⚠️ Important :</strong> Ce jeton ne peut être utilisé qu'une seule fois. 
                                Ne partagez pas vos identifiants. Conservez cette carte en lieu sûr.
                            </div>
                        </div>
                        
                        <div class="photo-box">
                            <p>📸 Photo d'identité</p>
                            ${imageForPrint}
                        </div>
                    </div>
                </div>
            </div>
        </body>
        </html>
        `;

        // Ouvrir une nouvelle fenêtre pour l'impression
        const printWindow = window.open('', '_blank');
        printWindow.document.write(printContent);
        printWindow.document.close();

        // Attendre que le contenu soit chargé puis imprimer
        printWindow.onload = function () {
            // Petit délai pour s'assurer que l'image est chargée
            setTimeout(() => {
                printWindow.print();
                // Optionnel: fermer la fenêtre après impression
                // printWindow.onafterprint = function() { printWindow.close(); };
            }, 500);
        };
    };

    // Fonction pour réinitialiser le formulaire avec les valeurs par défaut
    const resetToDefaultValues = () => {
        setFormData(DEFAULT_FORM_VALUES);
        setImage(null);
        setImagePreview(null);
    };

    return (
        <Box
            sx={{
                height: "100vh",
                overflow: "hidden",
                background: "linear-gradient(135deg, rgba(93, 167, 241, 0.85), rgba(33, 150, 243, 0.8))",
                py: { xs: 2, sm: 4 }
            }}
        >
            <Box
                sx={{
                    height: "100%",
                    overflowY: "auto",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    p: { xs: 1, sm: 2, md: 3 },
                }}
            >
                <Card
                    sx={{
                        maxWidth: 700,
                        width: "100%",
                        borderRadius: { xs: 3, sm: 4 },
                        boxShadow: (theme) => theme.shadows[10],
                        overflow: "hidden",
                        border: "1px solid rgba(255,255,255,0.2)",
                        background: "rgba(255,255,255,0.95)",
                        backdropFilter: "blur(10px)",
                    }}
                >
                    {/* En-tête stylisé */}
                    <Box
                        sx={{
                            textAlign: "center",
                            pt: 4,
                            pb: 2,
                            px: { xs: 2, sm: 4 },
                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                        }}
                    >
                        <Avatar
                            sx={{
                                bgcolor: "white",
                                color: "primary.main",
                                width: { xs: 56, sm: 64 },
                                height: { xs: 56, sm: 64 },
                                mb: 2,
                                mx: "auto",
                                boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
                                transition: "transform 0.2s",
                                "&:hover": { transform: "scale(1.1)" }
                            }}
                        >
                            <HowToVoteIcon sx={{ fontSize: { xs: 30, sm: 36 } }} />
                        </Avatar>
                        <Typography
                            variant="h4"
                            component="h1"
                            sx={{
                                fontWeight: 800,
                                fontSize: { xs: "1.4rem", sm: "2rem" },
                                textShadow: "2px 2px 4px rgba(0,0,0,0.2)"
                            }}
                        >
                            Inscription
                        </Typography>
                        <Typography variant="subtitle1" sx={{ opacity: 0.9, mt: 1 }}>
                            Vote Électronique Sécurisé
                        </Typography>
                    </Box>

                    <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
                        <Stack spacing={3} component="form" onSubmit={handleSubmit}>
                            {error && (
                                <Alert severity="error" sx={{ borderRadius: 2 }}>
                                    {error}
                                </Alert>
                            )}
                            {success && (
                                <Alert severity="success" sx={{ borderRadius: 2 }}>
                                    {success}
                                </Alert>
                            )}

                            {/* Zone de photo améliorée */}
                            <Box sx={{ textAlign: 'center', mb: 2 }}>
                                <input
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    id="image-upload"
                                    type="file"
                                    onChange={handleImageChange}
                                />
                                <label htmlFor="image-upload">
                                    <Box
                                        sx={{
                                            width: { xs: 100, sm: 120 },
                                            height: { xs: 100, sm: 120 },
                                            borderRadius: '50%',
                                            border: '3px solid',
                                            borderColor: imagePreview ? 'primary.main' : 'grey.300',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            margin: '0 auto',
                                            backgroundImage: imagePreview ? `url(${imagePreview})` : 'none',
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center',
                                            transition: 'all 0.3s ease',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                            '&:hover': {
                                                borderColor: 'primary.main',
                                                transform: 'scale(1.02)',
                                                boxShadow: '0 6px 16px rgba(0,0,0,0.2)'
                                            }
                                        }}
                                    >
                                        {!imagePreview && (
                                            <PhotoCameraIcon sx={{ fontSize: { xs: 36, sm: 40 }, color: 'grey.400' }} />
                                        )}
                                    </Box>
                                </label>
                                <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary', fontWeight: 500 }}>
                                    Photo d'identité (obligatoire)
                                </Typography>
                            </Box>

                            {/* Formulaire avec icônes - tous les champs ont size="medium" */}
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="Nom"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.nom}
                                        onChange={handleInputChange('nom')}
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <PersonIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="Prénoms"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.prenom}
                                        onChange={handleInputChange('prenom')}
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <BadgeIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                            </Grid>

                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="CIN (12 chiffres)"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.cin}
                                        onChange={handleInputChange('cin')}
                                        required
                                        inputProps={{ maxLength: 12 }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <BadgeIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="Date de naissance"
                                        type="date"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.dateNaissance}
                                        onChange={handleInputChange('dateNaissance')}
                                        required
                                        InputLabelProps={{ shrink: true }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <CakeIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                            </Grid>
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="Adresse"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.adresse}
                                        onChange={handleInputChange('adresse')}
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <HomeIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        size="medium"
                                        label="Profession"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.profession}
                                        onChange={handleInputChange('profession')}
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <WorkIcon color="primary" />
                                                </InputAdornment>
                                            )
                                        }}
                                    />
                                </Grid>
                            </Grid>

                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Téléphone (10 chiffres)"
                                        variant="outlined"
                                        size="medium"
                                        fullWidth
                                        value={formData.telephone}
                                        onChange={handleInputChange("telephone")}
                                        required
                                        inputProps={{ maxLength: 10 }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <PhoneIcon color="primary" />
                                                </InputAdornment>
                                            ),
                                        }}
                                    />
                                </Grid>

                                <Grid item xs={12} sm={6}>
                                    <FormControl fullWidth>
                                        <InputLabel>Rôle</InputLabel>
                                        <Select
                                            value={formData.role}
                                            label="Rôle"
                                            onChange={handleInputChange('role')}
                                        >
                                            <MenuItem value="electeur">Électeur</MenuItem>
                                            <MenuItem value="administrateur">Administrateur</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                            </Grid>

                            {/* Bouton de réinitialisation */}
                            <Button
                                type="button"
                                variant="outlined"
                                fullWidth
                                size="large"
                                onClick={resetToDefaultValues}
                                sx={{
                                    mb: 1,
                                    borderColor: 'primary.main',
                                    color: 'primary.main',
                                    '&:hover': {
                                        borderColor: 'primary.dark',
                                        backgroundColor: 'rgba(102,126,234,0.04)'
                                    }
                                }}
                            >
                                Réinitialiser les valeurs par défaut
                            </Button>

                            <Button
                                type="submit"
                                variant="contained"
                                fullWidth
                                size="large"
                                startIcon={<PersonAddIcon />}
                                sx={{
                                    mt: 3,
                                    py: 1.5,
                                    background: "linear-gradient(45deg, #667eea 30%, #764ba2 90%)",
                                    boxShadow: "0 4px 12px rgba(102,126,234,0.4)",
                                    transition: "all 0.3s",
                                    "&:hover": {
                                        background: "linear-gradient(45deg, #5a6fd6 30%, #6a4292 90%)",
                                        boxShadow: "0 6px 16px rgba(102,126,234,0.6)",
                                        transform: "translateY(-2px)"
                                    },
                                    "&:disabled": {
                                        background: "#e0e0e0",
                                        boxShadow: "none"
                                    }
                                }}
                                disabled={!image}
                            >
                                S'inscrire
                            </Button>
                        </Stack>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            textAlign="center"
                            sx={{ mt: 4, fontSize: { xs: '0.9rem', sm: '1rem' } }}
                        >
                            Déjà inscrit ?{" "}
                            <Button
                                variant="text"
                                onClick={() => navigate("/login")}
                                sx={{ fontWeight: 600, textTransform: 'none' }}
                            >
                                Se connecter
                            </Button>
                        </Typography>
                    </CardContent>
                </Card>

                {/* Dialog amélioré */}
                <Dialog
                    open={showTokenDialog}
                    onClose={() => setShowTokenDialog(false)}
                    maxWidth="md"
                    fullWidth
                    PaperProps={{
                        sx: {
                            borderRadius: { xs: 2, sm: 3 },
                            background: "linear-gradient(145deg, #ffffff 0%, #f8f9ff 100%)"
                        }
                    }}
                >
                    <DialogTitle sx={{
                        textAlign: 'center',
                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        color: 'white',
                        py: 2
                    }}>
                        <HowToVoteIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                        Carte de Vote Générée
                    </DialogTitle>
                    <DialogContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
                        {voteToken && (
                            <Stack spacing={3}>
                                <Alert severity="success" sx={{ borderRadius: 2 }}>
                                    Inscription réussie ! Conservez ces informations précieusement.
                                </Alert>

                                <Grid container spacing={3}>
                                    {/* Informations principales */}
                                    <Grid item xs={12} md={8}>
                                        <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 2, borderRadius: 2, boxShadow: 2 }}>
                                            <Typography variant="h6" gutterBottom color="primary">
                                                Identifiants de connexion
                                            </Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                                <Typography sx={{ flex: 1, wordBreak: 'break-word' }}>
                                                    <strong>Nom d'utilisateur :</strong> {voteToken.username}
                                                </Typography>
                                                <IconButton size="small" onClick={() => copyToClipboard(voteToken.username)}>
                                                    <ContentCopyIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                <Typography sx={{ flex: 1, wordBreak: 'break-word' }}>
                                                    <strong>Mot de passe :</strong> {voteToken.password}
                                                </Typography>
                                                <IconButton size="small" onClick={() => copyToClipboard(voteToken.password)}>
                                                    <ContentCopyIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        </Paper>

                                        <Paper sx={{
                                            p: { xs: 2, sm: 3 },
                                            bgcolor: 'primary.50',
                                            borderRadius: 2,
                                            border: '1px solid',
                                            borderColor: 'primary.light'
                                        }}>
                                            <Typography variant="h6" gutterBottom color="primary.dark">
                                                Jeton de Vote (Usage unique)
                                            </Typography>
                                            <Box sx={{
                                                p: 1.5,
                                                bgcolor: 'white',
                                                borderRadius: 2,
                                                border: '1px solid',
                                                borderColor: 'primary.main',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1
                                            }}>
                                                <Typography
                                                    sx={{
                                                        fontFamily: 'monospace',
                                                        wordBreak: 'break-all',
                                                        flex: 1,
                                                        fontSize: { xs: '0.8rem', sm: '0.9rem' },
                                                        fontWeight: 500
                                                    }}
                                                >
                                                    {voteToken.token}
                                                </Typography>
                                                <IconButton onClick={() => copyToClipboard(voteToken.token)}>
                                                    <ContentCopyIcon />
                                                </IconButton>
                                            </Box>
                                        </Paper>
                                    </Grid>

                                    {/* Photo */}
                                    <Grid item xs={12} md={4}>
                                        <Box sx={{ textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                            <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary' }}>
                                                Photo d'identité
                                            </Typography>
                                            <Box
                                                sx={{
                                                    width: { xs: 100, sm: 120 },
                                                    height: { xs: 100, sm: 120 },
                                                    borderRadius: '50%',
                                                    border: '3px solid',
                                                    borderColor: 'primary.main',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    overflow: 'hidden',
                                                    bgcolor: 'grey.100',
                                                    mx: 'auto',
                                                    boxShadow: 2
                                                }}
                                            >
                                                {userPhoto ? (
                                                    <img
                                                        src={userPhoto}
                                                        alt="Photo d'identité"
                                                        style={{
                                                            width: '100%',
                                                            height: '100%',
                                                            objectFit: 'cover'
                                                        }}
                                                    />
                                                ) : (
                                                    <PhotoCameraIcon sx={{ fontSize: 40, color: 'grey.500' }} />
                                                )}
                                            </Box>
                                        </Box>
                                    </Grid>
                                </Grid>

                                <Alert severity="warning" sx={{ borderRadius: 2 }}>
                                    <strong>Important :</strong> Le jeton ne peut être utilisé qu'une seule fois.
                                    Ne partagez pas vos identifiants.
                                </Alert>
                            </Stack>
                        )}
                    </DialogContent>
                    <DialogActions sx={{ p: 2, gap: 1 }}>
                        <Button
                            onClick={printVoteCard}
                            startIcon={<PrintIcon />}
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Imprimer
                        </Button>
                        <Button
                            onClick={() => setShowTokenDialog(false)}
                            variant="contained"
                            sx={{
                                borderRadius: 2,
                                background: "linear-gradient(45deg, #667eea 30%, #764ba2 90%)",
                                "&:hover": { background: "linear-gradient(45deg, #5a6fd6 30%, #6a4292 90%)" }
                            }}
                        >
                            Fermer
                        </Button>
                    </DialogActions>
                </Dialog>
            </Box>
        </Box>
    );
}