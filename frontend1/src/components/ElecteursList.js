import React, { useEffect, useState, useRef, useCallback } from "react";
import {
    Box,
    Typography,
    CircularProgress,
    Paper,
    Button,
    Card,
    CardContent,
    Chip,
    Avatar,
    TextField,
    InputAdornment,
    ToggleButton,
    ToggleButtonGroup,
    useTheme,
    alpha,
} from "@mui/material";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import WorkIcon from "@mui/icons-material/Work";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PhoneIcon from "@mui/icons-material/Phone";
import Sidebar from "./Sidebar";
import axios from "axios";

// ------------------------ CONFIGURATION AXIOS ------------------------
const API_URL = "http://127.0.0.1:8000";
const api = axios.create({ baseURL: API_URL });

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers["Authorization"] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Intercepteur pour gérer les erreurs 401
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

// ------------------------ COMPONENT ------------------------
export default function ElecteursList() {
    const theme = useTheme();
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [displayedUsers, setDisplayedUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchingMore, setFetchingMore] = useState(false);
    const [error, setError] = useState(null);
    const [searchText, setSearchText] = useState("");
    const [filterRole, setFilterRole] = useState("all");

    const listRef = useRef();

    // --- Chargement initial des utilisateurs ---
    const fetchUsers = async () => {
        try {
            const res = await api.get("/users/all");
            setUsers(res.data);
            setDisplayedUsers(res.data.slice(0, 10));
        } catch (err) {
            setError("Impossible de charger les utilisateurs.");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // --- Lazy loading automatique ---
    const handleScroll = useCallback(() => {
        const el = listRef.current;
        if (!el || fetchingMore) return;

        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
            loadMore();
        }
    }, [fetchingMore, displayedUsers, filterRole, searchText]);

    const loadMore = async () => {
        if (displayedUsers.length >= filteredUsers.length) return;
        setFetchingMore(true);

        setTimeout(() => {
            setDisplayedUsers((prev) =>
                filteredUsers.slice(0, prev.length + 10)
            );
            setFetchingMore(false);
        }, 500);
    };

    useEffect(() => {
        const el = listRef.current;
        if (el) {
            el.addEventListener("scroll", handleScroll);
            return () => el.removeEventListener("scroll", handleScroll);
        }
    }, [handleScroll]);

    // --- Filtrage ---
    const filteredUsers = users.filter((u) => {
        const matchesSearch =
            u.nom?.toLowerCase().includes(searchText.toLowerCase()) ||
            u.prenom?.toLowerCase().includes(searchText.toLowerCase()) ||
            u.cin?.toLowerCase().includes(searchText.toLowerCase()) ||
            u.profession?.toLowerCase().includes(searchText.toLowerCase());
        const matchesRole =
            filterRole === "all" ||
            (filterRole === "admin" && u.role === "admin") ||
            (filterRole === "electeur" && u.role === "electeur");
        return matchesSearch && matchesRole;
    });

    const extractFilename = (filePath, withPath = false) => {
        if (!filePath || filePath === "string") return null;
        const parts = filePath.trim().split(/[/\\]/);
        let filename = parts[parts.length - 1];
        filename = filename.replace(/\s+/g, "_"); // Remplacer espaces par underscore
        if (withPath) {
            return `media/photos/${filename}`;
        }
        return filename;
    };




    useEffect(() => {
        setDisplayedUsers(filteredUsers.slice(0, 10));
    }, [filterRole, searchText, users]);

    const cardMotion = {
        hidden: { opacity: 0, y: 20, scale: 0.98 },
        visible: { opacity: 1, y: 0, scale: 1 },
    };

    if (loading) {
        return (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#f8f9fc" }}>
            <Sidebar />
            <Box sx={{ flexGrow: 1, p: 4 }}>
                {/* Header */}
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                    <Box>
                        <Typography variant="h4" fontWeight={700}>
                            Gestion des utilisateurs
                        </Typography>
                        <Typography color="text.secondary">
                            Liste interactive avec défilement infini et filtres
                        </Typography>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate("/register")}
                        sx={{
                            borderRadius: 3,
                            px: 3,
                            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                        }}
                    >
                        Ajouter
                    </Button>
                </Box>

                {/* Recherche et filtre */}
                <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
                    <TextField
                        placeholder="Rechercher un utilisateur..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon color="action" />
                                </InputAdornment>
                            ),
                        }}
                        sx={{
                            flexGrow: 1,
                            "& .MuiOutlinedInput-root": {
                                borderRadius: 3,
                                bgcolor: "white",
                            },
                        }}
                    />
                    <ToggleButtonGroup
                        value={filterRole}
                        exclusive
                        onChange={(e, val) => val && setFilterRole(val)}
                        sx={{
                            "& .MuiToggleButton-root": {
                                textTransform: "none",
                                border: "none",
                                px: 3,
                                borderRadius: 2,
                                fontWeight: 600,
                                "&.Mui-selected": {
                                    backgroundColor: theme.palette.warning.main,
                                    color: "white",
                                },
                            },
                        }}
                    >
                        <ToggleButton value="all">Tous</ToggleButton>
                        <ToggleButton value="admin">Admins</ToggleButton>
                        <ToggleButton value="electeur">Électeurs</ToggleButton>
                    </ToggleButtonGroup>
                </Box>

                {/* Liste des utilisateurs */}
                <Paper
                    ref={listRef}
                    sx={{
                        p: 2,
                        height: "75vh",
                        overflowY: "auto",
                        borderRadius: 4,
                        bgcolor: "white",
                        boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.08)}`,
                        scrollBehavior: "smooth",
                    }}
                >
                    {displayedUsers.length === 0 && (
                        <Typography color="text.secondary" textAlign="center" mt={4}>
                            Aucun utilisateur trouvé.
                        </Typography>
                    )}

                    {displayedUsers.map((user, idx) => (
                        <motion.div
                            key={user.id}
                            variants={cardMotion}
                            initial="hidden"
                            animate="visible"
                            transition={{ delay: idx * 0.05 }}
                        >
                            <Card
                                sx={{
                                    mb: 2.5,
                                    borderRadius: 4,
                                    p: 2,
                                    background: `linear-gradient(145deg, ${alpha(
                                        theme.palette.background.paper,
                                        0.95
                                    )}, ${alpha(theme.palette.grey[100], 0.9)})`,
                                    boxShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.08)}`,
                                    "&:hover": {
                                        transform: "scale(1.01)",
                                        boxShadow: `0 8px 25px ${alpha(theme.palette.primary.main, 0.15)}`,
                                    },
                                    transition: "all 0.25s ease",
                                }}
                            >
                                <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                        <Avatar
                                            src={
                                                user.photo && user.photo !== "string"
                                                    ? `${API_URL}/${extractFilename(user.photo, true)}`
                                                    : undefined
                                            }
                                            sx={{
                                                width: 56,
                                                height: 56,
                                                fontSize: 20,
                                                fontWeight: 700,
                                                bgcolor: user.role === "admin" ? theme.palette.error.main : theme.palette.primary.main,
                                                boxShadow: `0 0 0 4px ${alpha(
                                                    user.role === "admin" ? theme.palette.error.light : theme.palette.primary.light,
                                                    0.3
                                                )}`,
                                            }}
                                        >
                                            {!user.photo && user.nom?.[0]}
                                        </Avatar>





                                        <Box>
                                            <Typography variant="h6" fontWeight={700}>
                                                {user.nom} {user.prenom}
                                            </Typography>
                                            <Chip
                                                label={user.role === "admin" ? "Administrateur" : "Électeur"}
                                                color={user.role === "admin" ? "error" : "primary"}
                                                size="small"
                                            />
                                        </Box>
                                    </Box>

                                    <Box
                                        sx={{
                                            mt: 1.5,
                                            display: "grid",
                                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                                            gap: 1,
                                            color: "text.secondary",
                                            fontSize: 14,
                                        }}
                                    >
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <CreditCardIcon fontSize="small" /> {user.cin}
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <WorkIcon fontSize="small" /> {user.profession}
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <LocationOnIcon fontSize="small" /> {user.adresse}
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <PhoneIcon fontSize="small" /> {user.telephone}
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}

                    {fetchingMore && (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                            <CircularProgress size={28} />
                        </Box>
                    )}
                </Paper>
            </Box>
        </Box>
    );
}
