// ✅ Tous les imports doivent être au tout début du fichier
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Avatar,
    Stack,
    Link,
    Alert,
    CircularProgress,
    Fade,
} from "@mui/material";
import ShieldIcon from "@mui/icons-material/Shield";
import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";

// ✅ 1️⃣ D’abord on définit l’URL
const API_URL = "http://127.0.0.1:8000";

// ✅ 2️⃣ Ensuite on crée l’instance axios
const api = axios.create({ baseURL: API_URL });

// ✅ 3️⃣ Puis on ajoute les intercepteurs
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) config.headers["Authorization"] = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);


export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();


    // 🔐 Fonction de connexion
    const loginUser = async (username, password) => {
        const formData = new URLSearchParams();
        formData.append("username", username);
        formData.append("password", password);

        const response = await api.post("/users/token", formData, {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });
        return response.data; // { access_token, username, role }
    };

    // 🧭 Soumission du formulaire
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const data = await loginUser(username, password);
            console.log("Connexion réussie :", data);

            if (data.access_token) {
                localStorage.setItem("token", data.access_token);
                localStorage.setItem("username", data.username);
                localStorage.setItem("role", data.role);
            }

            // Redirection selon le rôle
            if (data.role?.toLowerCase() === "admin") {
                navigate("/admin-dashboard");
            } else if (data.role?.toLowerCase() === "electeur") {
                navigate("/vote");
            } else {
                navigate("/");
            }
        } catch (err) {
            console.error("Erreur login :", err.response?.data || err);
            let msg = "Échec de la connexion. Vérifie ton nom d'utilisateur et ton mot de passe.";
            if (err.response?.data?.detail) {
                msg = Array.isArray(err.response.data.detail)
                    ? err.response.data.detail.map((d) => d.msg).join(", ")
                    : err.response.data.detail;
            }
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleClickShowPassword = () => setShowPassword(!showPassword);

    // 🧱 Interface utilisateur
    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundImage: "url('/api/placeholder/1920/1080')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                position: "relative",
                p: 2,
                "&::before": {
                    content: '""',
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: "linear-gradient(135deg, rgba(93, 167, 241, 0.85), rgba(33, 150, 243, 0.8))",
                },
            }}
        >
            <Fade in={true} timeout={800}>
                <Card
                    sx={{
                        maxWidth: 450,
                        width: "100%",
                        p: 4,
                        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.2)",
                        borderRadius: 3,
                        zIndex: 1,
                        background: "rgba(255, 255, 255, 0.95)",
                        backdropFilter: "blur(10px)",
                    }}
                >
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
                        <Avatar
                            sx={{
                                bgcolor: "primary.main",
                                width: 70,
                                height: 70,
                                mb: 2,
                                boxShadow: "0 4px 12px rgba(25, 118, 210, 0.4)",
                            }}
                        >
                            <ShieldIcon fontSize="large" />
                        </Avatar>
                        <Typography variant="h4" fontWeight="bold" color="primary" gutterBottom>
                            Vote Sécurisé
                        </Typography>
                        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1 }}>
                            Système de vote électronique cryptographique
                        </Typography>
                    </Box>

                    <CardContent sx={{ p: 0 }}>
                        <form onSubmit={handleSubmit}>
                            <Stack spacing={3}>
                                {error && (
                                    <Alert severity="error" sx={{ borderRadius: 2, alignItems: "center" }}>
                                        {error}
                                    </Alert>
                                )}

                                <TextField
                                    label="Nom d'utilisateur"
                                    variant="outlined"
                                    fullWidth
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <PersonIcon color="primary" />
                                            </InputAdornment>
                                        ),
                                    }}
                                    disabled={loading}
                                    sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                                />

                                <TextField
                                    label="Mot de passe"
                                    variant="outlined"
                                    type={showPassword ? "text" : "password"}
                                    fullWidth
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LockIcon color="primary" />
                                            </InputAdornment>
                                        ),
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <IconButton onClick={handleClickShowPassword} edge="end">
                                                    {showPassword ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            </InputAdornment>
                                        ),
                                    }}
                                    disabled={loading}
                                    sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
                                />

                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="primary"
                                    fullWidth
                                    disabled={loading}
                                    size="large"
                                    startIcon={loading ? <CircularProgress size={20} /> : null}
                                    sx={{
                                        py: 1.5,
                                        borderRadius: 2,
                                        fontSize: "1rem",
                                        fontWeight: "bold",
                                        textTransform: "none",
                                        boxShadow: "0 4px 8px rgba(25, 118, 210, 0.4)",
                                        "&:hover": { boxShadow: "0 6px 12px rgba(25, 118, 210, 0.5)" },
                                    }}
                                >
                                    {loading ? "Connexion..." : "Se connecter"}
                                </Button>
                            </Stack>
                        </form>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            textAlign="center"
                            sx={{ mt: 4 }}
                        >
                            Pas encore de compte ?{" "}
                            <Link
                                component="button"
                                variant="body2"
                                onClick={() => navigate("/register")}
                                sx={{
                                    fontWeight: "bold",
                                    color: "primary.main",
                                    "&:hover": { color: "primary.dark" },
                                }}
                            >
                                S'inscrire
                            </Link>
                        </Typography>
                    </CardContent>
                </Card>
            </Fade>
        </Box>
    );
}
