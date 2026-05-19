// src/components/RegisterAdmin.js 
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "./Sidebar";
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
    IconButton
} from "@mui/material";
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import QrCodeIcon from '@mui/icons-material/QrCode';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PrintIcon from '@mui/icons-material/Print';

export default function RegisterAdmin() {
    const [formData, setFormData] = useState({
        nom: "",
        prenom: "",
        cin: "",
        dateNaissance: "",
        adresse: "",
        profession: "",
        telephone: "",
        role: "electeur"
    });
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [voteToken, setVoteToken] = useState(null);
    const [showTokenDialog, setShowTokenDialog] = useState(false);
    const [userPhoto, setUserPhoto] = useState(null);

    // URL de ton backend FastAPI
    const API_URL = "http://127.0.0.1:8000";
    // Crée une instance Axios 
    const api = axios.create({ baseURL: API_URL, });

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



            // Réinitialiser le formulaire
            setFormData({
                nom: "",
                prenom: "",
                cin: "",
                dateNaissance: "",
                adresse: "",
                profession: "",
                telephone: "",
                role: "electeur"
            });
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
        const imageForPrint = userPhoto
            ? `<img src="${userPhoto}" style="width: 80px; height: 80px; border-radius: 4px; object-fit: cover; border: 2px solid #1976d2;" />`
            : '';

        const printContent = `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 2px solid #1976d2; border-radius: 10px; max-width: 600px;">
            <h2 style="color: #1976d2; text-align: center; margin-bottom: 20px;">CARTE DE VOTE ÉLECTRONIQUE</h2>
            
            <div style="display: flex; align-items: flex-start; gap: 20px; margin-bottom: 20px;">
                <div style="flex: 1;">
                    <div style="background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 8px;">
                        <p style="margin: 5px 0;"><strong>Nom:</strong> ${voteToken.nom}</p>
                        <p style="margin: 5px 0;"><strong>Prénom:</strong> ${voteToken.prenom}</p>
                        <p style="margin: 5px 0;"><strong>Identifiant:</strong> ${voteToken.username}</p>
                        <p style="margin: 5px 0;"><strong>Mot de passe:</strong> ${voteToken.password}</p>
                    </div>
                    <div style="background: #e3f2fd; padding: 15px; margin: 10px 0; border-radius: 8px;">
                        <p style="margin: 5px 0;"><strong>JETON DE VOTE:</strong></p>
                        <p style="font-size: 14px; font-weight: bold; word-break: break-all; margin: 10px 0; padding: 10px; background: white; border: 1px solid #1976d2; border-radius: 4px;">${voteToken.token}</p>
                    </div>
                </div>
                <div style="text-align: center; min-width: 100px;">
                    <p style="margin: 0 0 10px 0; font-size: 12px; color: #666;">Photo</p>
                    ${imageForPrint || '<div style="width: 80px; height: 80px; border: 2px dashed #ccc; display: flex; align-items: center; justify-content: center; color: #999; font-size: 12px;">Aucune</div>'}
                </div>
            </div>
        </div>
    `;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.print();
    };

    return (
        <Box sx={{ display: "flex", minHeight: "100vh" }}>
            <Sidebar />

            <Box
                sx={{
                    flex: 1,
                    minHeight: "100vh",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    bgcolor: "grey.100",
                    p: 2,
                }}
            >
                <Card sx={{ maxWidth: 600, width: "100%", p: 3 }}>
                    {/* En-tête simple */}
                    <Box sx={{ textAlign: "center", mb: 4 }}>
                        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56, mb: 2, mx: 'auto' }}>
                            <HowToVoteIcon />
                        </Avatar>
                        <Typography variant="h5" fontWeight="bold">
                            Inscription Vote Électronique
                        </Typography>
                    </Box>

                    <CardContent>
                        <Stack spacing={3} component="form" onSubmit={handleSubmit}>
                            {error && <Alert severity="error">{error}</Alert>}
                            {success && <Alert severity="success">{success}</Alert>}

                            {/* Photo simple */}
                            <Box sx={{ textAlign: 'center' }}>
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
                                            width: 100,
                                            height: 100,
                                            border: '2px dashed #ccc',
                                            borderRadius: '8px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            margin: '0 auto',
                                            backgroundImage: imagePreview ? `url(${imagePreview})` : 'none',
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center',
                                            '&:hover': { borderColor: 'primary.main' }
                                        }}
                                    >
                                        {!imagePreview && <PhotoCameraIcon sx={{ fontSize: 30, color: 'grey.500' }} />}
                                    </Box>
                                </label>
                                <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                                    Photo d'identité (obligatoire)
                                </Typography>
                            </Box>

                            {/* Formulaire simple */}
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Nom"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.nom}
                                        onChange={handleInputChange('nom')}
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Prénoms"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.prenom}
                                        onChange={handleInputChange('prenom')}
                                        required
                                    />
                                </Grid>
                            </Grid>

                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="CIN (12 chiffres)"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.cin}
                                        onChange={handleInputChange('cin')}
                                        required
                                        inputProps={{ maxLength: 12 }}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Date de naissance"
                                        type="date"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.dateNaissance}
                                        onChange={handleInputChange('dateNaissance')}
                                        required
                                        InputLabelProps={{
                                            shrink: true,
                                        }}
                                    />
                                </Grid>
                            </Grid>

                            <TextField
                                label="Adresse"
                                variant="outlined"
                                fullWidth
                                value={formData.adresse}
                                onChange={handleInputChange('adresse')}
                                required
                            />

                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Profession"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.profession}
                                        onChange={handleInputChange('profession')}
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        label="Téléphone (10 chiffres)"
                                        variant="outlined"
                                        fullWidth
                                        value={formData.telephone}
                                        onChange={handleInputChange('telephone')}
                                        required
                                        inputProps={{ maxLength: 10 }}
                                    />
                                </Grid>
                            </Grid>

                            <FormControl fullWidth>
                                <InputLabel>Rôle</InputLabel>
                                <Select
                                    value={formData.role}
                                    label="Rôle"
                                    onChange={handleInputChange('role')}
                                >
                                    <MenuItem value="electeur">Électeur</MenuItem>
                                    <MenuItem value="electeur">Administrateur</MenuItem>
                                </Select>
                            </FormControl>

                            <Button
                                type="submit"
                                variant="contained"
                                fullWidth
                                size="large"
                                startIcon={<PersonAddIcon />}
                                sx={{ mt: 2 }}
                                disabled={!image}
                            >
                                S'inscrire
                            </Button>

                        </Stack>

                        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 3 }}>
                            Déjà inscrit ?{" "}
                            <Button variant="text" onClick={() => navigate("/login")}>
                                Se connecter
                            </Button>
                        </Typography>
                    </CardContent>
                </Card>

                {/* Dialog simplifié */}
                <Dialog
                    open={showTokenDialog}
                    onClose={() => setShowTokenDialog(false)}
                    maxWidth="md"
                    fullWidth
                >
                    <DialogTitle sx={{ textAlign: 'center', bgcolor: 'primary.main', color: 'white' }}>
                        <HowToVoteIcon sx={{ mr: 1 }} />
                        Carte de Vote Générée
                    </DialogTitle>
                    <DialogContent sx={{ p: 3 }}>
                        {voteToken && (
                            <Stack spacing={3}>
                                <Alert severity="success">
                                    Inscription réussie ! Conservez ces informations.
                                </Alert>

                                <Grid container spacing={3}>
                                    {/* Informations principales */}
                                    <Grid item xs={12} md={8}>
                                        <Paper sx={{ p: 2, mb: 2 }}>
                                            <Typography variant="h6" gutterBottom>
                                                Identifiants de connexion
                                            </Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                <Typography sx={{ flex: 1 }}>
                                                    <strong>Nom d'utilisateur :</strong> {voteToken.username}
                                                </Typography>
                                                <IconButton size="small" onClick={() => copyToClipboard(voteToken.username)}>
                                                    <ContentCopyIcon />
                                                </IconButton>
                                            </Box>
                                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                                <Typography sx={{ flex: 1 }}>
                                                    <strong>Mot de passe :</strong> {voteToken.password}
                                                </Typography>
                                                <IconButton size="small" onClick={() => copyToClipboard(voteToken.password)}>
                                                    <ContentCopyIcon />
                                                </IconButton>
                                            </Box>
                                        </Paper>

                                        <Paper sx={{ p: 2, bgcolor: 'primary.50' }}>
                                            <Typography variant="h6" gutterBottom color="primary">
                                                Jeton de Vote (Usage unique)
                                            </Typography>
                                            <Box sx={{
                                                p: 1,
                                                bgcolor: 'white',
                                                borderRadius: 1,
                                                border: '1px solid',
                                                borderColor: 'primary.main',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}>
                                                <Typography
                                                    sx={{
                                                        fontFamily: 'monospace',
                                                        wordBreak: 'break-all',
                                                        flex: 1,
                                                        fontSize: '0.9rem'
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
                                        <Box sx={{ textAlign: 'center' }}>
                                            <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                                Photo d'identité
                                            </Typography>
                                            <Box
                                                sx={{
                                                    width: 120,
                                                    height: 120,
                                                    border: '2px solid',
                                                    borderColor: 'primary.main',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    overflow: 'hidden',
                                                    bgcolor: 'grey.100',
                                                    mx: 'auto'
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
                                                    <PhotoCameraIcon sx={{ fontSize: 30, color: 'grey.500' }} />
                                                )}
                                            </Box>
                                        </Box>
                                    </Grid>
                                </Grid>

                                <Alert severity="warning">
                                    <strong>Important :</strong> Le jeton ne peut être utilisé qu'une seule fois.
                                    Ne partagez pas vos identifiants.
                                </Alert>
                            </Stack>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={printVoteCard} startIcon={<PrintIcon />}>
                            Imprimer
                        </Button>
                        <Button onClick={() => setShowTokenDialog(false)} variant="contained">
                            Fermer
                        </Button>
                    </DialogActions>
                </Dialog>
            </Box>
        </Box>
    );
}