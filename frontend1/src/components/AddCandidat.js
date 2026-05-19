import React, { useState, useEffect } from "react";
import {
    Box,
    Button,
    TextField,
    Stack,
    Grid,
    Select,
    MenuItem,
    InputLabel,
    FormControl,
    Alert,
    Typography,
    Avatar,
    CircularProgress,
} from "@mui/material";
import { PhotoCamera, Delete } from "@mui/icons-material";
import api from "../services/api";
import Sidebar from "./Sidebar";

export default function AddCandidat() {
    const [formData, setFormData] = useState({
        election_id: "",
        nom: "",
        prenom: "",
        cin: "",
        dateNaissance: "",
        adresse: "",
        profession: "",
        telephone: "",
        objectif: "",
    });
    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [elections, setElections] = useState([]);
    const [success, setSuccess] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchElections = async () => {
            try {
                setLoading(true);
                const res = await api.get("/elections/future", {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                });
                console.log("Élections récupérées:", res.data);
                setElections(res.data);
            } catch (err) {
                console.error("Erreur chargement élections", err);
                setError("Impossible de charger les élections futures");
            } finally {
                setLoading(false);
            }
        };
        fetchElections();
    }, []);

    const handleChange = (field) => (e) => {
        setFormData({ ...formData, [field]: e.target.value });
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setError("Veuillez sélectionner une image valide");
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                setError("L'image ne doit pas dépasser 5MB");
                return;
            }

            setPhoto(file);
            setError(null); // Clear previous errors

            const reader = new FileReader();
            reader.onload = (e) => {
                setPhotoPreview(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemovePhoto = () => {
        setPhoto(null);
        setPhotoPreview(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setSubmitting(true);

        console.log("Données du formulaire:", formData);
        console.log("Photo:", photo);

        // Validation de l'élection sélectionnée
        if (!formData.election_id) {
            setError("Veuillez sélectionner une élection");
            setSubmitting(false);
            return;
        }

        // Validation des champs requis
        const requiredFields = ['nom', 'prenom', 'cin', 'dateNaissance', 'adresse', 'profession', 'telephone', 'objectif'];
        const missingFields = requiredFields.filter(field => !formData[field]);

        if (missingFields.length > 0) {
            setError(`Veuillez remplir tous les champs obligatoires: ${missingFields.join(', ')}`);
            setSubmitting(false);
            return;
        }

        try {
            const data = new FormData();

            // Ajouter tous les champs du formulaire
            Object.keys(formData).forEach((key) => {
                if (formData[key] !== undefined && formData[key] !== null && formData[key] !== '') {
                    data.append(key, formData[key]);
                    console.log(`Ajouté à FormData: ${key}=${formData[key]}`);
                }
            });

            if (photo) {
                data.append("image", photo);
                console.log("Photo ajoutée à FormData");
            }

            // Afficher le contenu de FormData (pour débogage)
            for (let [key, value] of data.entries()) {
                console.log(key, value);
            }

            console.log("Envoi de la requête à /candidats/");

            // CORRECTION: Ajout du slash final à l'URL
            const response = await api.post("/candidats/", data, {
                headers: {
                    "Content-Type": "multipart/form-data",
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
            });

            console.log("Réponse reçue:", response.data);

            setSuccess("✅ Candidat ajouté avec succès !");
            setFormData({
                election_id: "",
                nom: "",
                prenom: "",
                cin: "",
                dateNaissance: "",
                adresse: "",
                profession: "",
                telephone: "",
                objectif: "",
            });
            setPhoto(null);
            setPhotoPreview(null);

        } catch (err) {
            console.error("Erreur complète:", err);
            console.error("Status de l'erreur:", err.response?.status);
            console.error("Données de l'erreur:", err.response?.data);
            console.error("Headers de l'erreur:", err.response?.headers);

            if (err.response?.status === 422 && Array.isArray(err.response?.data?.detail)) {
                const messages = err.response.data.detail.map(
                    (d) => `${d.loc.join(" → ")} : ${d.msg}`
                );
                setError(messages.join(" | "));
            } else if (err.response?.data?.detail) {
                setError(err.response.data.detail);
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else if (err.code === 'ERR_NETWORK') {
                setError("❌ Erreur de connexion au serveur. Vérifiez que le serveur est démarré.");
            } else if (err.response?.status === 404) {
                setError("❌ Endpoint non trouvé. Vérifiez la configuration de l'API.");
            } else {
                setError("❌ Erreur lors de l'ajout du candidat. Veuillez vérifier vos données.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box sx={{ display: "flex", minHeight: "100vh" }}>
            <Sidebar />

            <Box sx={{ p: 3, maxWidth: 600, margin: "0 auto", flexGrow: 1 }}>
                <form onSubmit={handleSubmit}>
                    <Stack spacing={2}>
                        {error && <Alert severity="error">{error}</Alert>}
                        {success && <Alert severity="success">{success}</Alert>}

                        {/* Preview de la photo */}
                        {photoPreview && (
                            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 2 }}>
                                <Avatar
                                    src={photoPreview}
                                    sx={{ width: 120, height: 120, mb: 1 }}
                                />
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    startIcon={<Delete />}
                                    onClick={handleRemovePhoto}
                                    disabled={submitting}
                                >
                                    Supprimer la photo
                                </Button>
                            </Box>
                        )}

                        {/* Champ de téléchargement de photo */}
                        <Box>
                            <input
                                accept="image/*"
                                style={{ display: 'none' }}
                                id="photo-upload"
                                type="file"
                                onChange={handlePhotoChange}
                                disabled={submitting}
                            />
                            <label htmlFor="photo-upload">
                                <Button
                                    variant="outlined"
                                    component="span"
                                    startIcon={<PhotoCamera />}
                                    fullWidth
                                    disabled={submitting}
                                >
                                    {photo ? "Changer la photo" : "Ajouter une photo"}
                                </Button>
                            </label>
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                                Formats acceptés: JPG, PNG, JPEG. Max: 5MB
                            </Typography>
                        </Box>

                        {/* Sélection de l'élection */}
                        <FormControl fullWidth required>
                            <InputLabel id="election-label">Élection</InputLabel>
                            <Select
                                labelId="election-label"
                                value={formData.election_id}
                                onChange={handleChange("election_id")}
                                label="Élection"
                                disabled={loading || submitting || elections.length === 0}
                            >
                                {loading ? (
                                    <MenuItem value="">
                                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                            <CircularProgress size={20} sx={{ mr: 1 }} />
                                            Chargement des élections...
                                        </Box>
                                    </MenuItem>
                                ) : elections.length === 0 ? (
                                    <MenuItem value="" disabled>
                                        Aucune élection future disponible
                                    </MenuItem>
                                ) : (
                                    elections.map((el) => (
                                        <MenuItem key={el.election_id} value={el.election_id}>
                                            {el.titre} - {new Date(el.date_debut).toLocaleDateString('fr-FR')}
                                        </MenuItem>
                                    ))
                                )}
                            </Select>
                        </FormControl>

                        <Grid container spacing={2}>
                            <Grid item xs={6}>
                                <TextField
                                    label="Nom"
                                    value={formData.nom}
                                    onChange={handleChange("nom")}
                                    required
                                    fullWidth
                                    disabled={submitting}
                                />
                            </Grid>
                            <Grid item xs={6}>
                                <TextField
                                    label="Prénom"
                                    value={formData.prenom}
                                    onChange={handleChange("prenom")}
                                    required
                                    fullWidth
                                    disabled={submitting}
                                />
                            </Grid>
                        </Grid>

                        <TextField
                            label="CIN"
                            value={formData.cin}
                            onChange={handleChange("cin")}
                            required
                            inputProps={{ maxLength: 12, pattern: "[0-9]*" }}
                            fullWidth
                            disabled={submitting}
                            helperText="12 chiffres uniquement"
                        />
                        <TextField
                            label="Date de naissance"
                            type="date"
                            value={formData.dateNaissance}
                            onChange={handleChange("dateNaissance")}
                            InputLabelProps={{ shrink: true }}
                            required
                            fullWidth
                            disabled={submitting}
                            inputProps={{
                                max: new Date().toISOString().split('T')[0]
                            }}
                        />
                        <TextField
                            label="Adresse"
                            value={formData.adresse}
                            onChange={handleChange("adresse")}
                            required
                            fullWidth
                            disabled={submitting}
                        />
                        <TextField
                            label="Profession"
                            value={formData.profession}
                            onChange={handleChange("profession")}
                            required
                            fullWidth
                            disabled={submitting}
                        />
                        <TextField
                            label="Téléphone"
                            value={formData.telephone}
                            onChange={handleChange("telephone")}
                            required
                            inputProps={{ maxLength: 10, pattern: "[0-9]*" }}
                            fullWidth
                            disabled={submitting}
                            helperText="10 chiffres uniquement"
                        />
                        <TextField
                            label="Objectif"
                            value={formData.objectif}
                            onChange={handleChange("objectif")}
                            multiline
                            rows={3}
                            required
                            fullWidth
                            disabled={submitting}
                        />

                        <Button
                            type="submit"
                            variant="contained"
                            color="primary"
                            size="large"
                            disabled={loading || submitting || elections.length === 0}
                            startIcon={submitting && <CircularProgress size={20} />}
                        >
                            {submitting ? "Ajout en cours..." : "Ajouter Candidat"}
                        </Button>
                    </Stack>
                </form>
            </Box>
        </Box>
    );
}