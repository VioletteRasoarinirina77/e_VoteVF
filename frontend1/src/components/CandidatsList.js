import React, { useEffect, useState, useRef, useCallback } from "react";
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    Avatar,
    Chip,
    Divider,
    Alert,
    CircularProgress,
    useTheme,
    alpha,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import PhoneIcon from "@mui/icons-material/Phone";
import BadgeIcon from "@mui/icons-material/Badge";
import BusinessIcon from "@mui/icons-material/Business";
import PlaceIcon from "@mui/icons-material/Place";
import Sidebar from "./Sidebar";
import axios from "axios";

const API_URL = "http://127.0.0.1:8000";

const getAxiosInstance = () => {
    const instance = axios.create({ baseURL: API_URL });
    const token = localStorage.getItem("token");
    if (token) instance.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    instance.interceptors.response.use(
        (response) => response,
        (error) => {
            if (error.response?.status === 401) {
                localStorage.removeItem("token");
                window.location.href = "/login";
            }
            return Promise.reject(error);
        }
    );
    return instance;
};

const LIMIT = 10;

export default function CandidatsList() {
    const [candidats, setCandidats] = useState([]);
    const [elections, setElections] = useState([]);
    const [selectedElection, setSelectedElection] = useState("");
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [offset, setOffset] = useState(0);
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("nom");
    const [sortOrder, setSortOrder] = useState("asc");

    const observer = useRef();
    const navigate = useNavigate();
    const theme = useTheme();
    const listContainerRef = useRef(null);

    // Récupérer les élections pour le filtre
    useEffect(() => {
        const fetchElections = async () => {
            try {
                const api = getAxiosInstance();
                const res = await api.get("/elections/all");
                setElections(res.data || []);
            } catch (err) {
                console.error("Erreur récupération élections :", err);
            }
        };
        fetchElections();
    }, []);

    useEffect(() => {
        if (listContainerRef.current) {
            listContainerRef.current.scrollTo({
                top: listContainerRef.current.scrollHeight,
                behavior: "smooth"
            });
        }
    }, [candidats]);

    const lastCandidatElementRef = useCallback(
        (node) => {
            if (loading) return;
            if (observer.current) observer.current.disconnect();
            observer.current = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && hasMore) setOffset((prev) => prev + LIMIT);
            });
            if (node) observer.current.observe(node);
        },
        [loading, hasMore]
    );

    const fetchCandidats = async () => {
        try {
            setLoading(true);
            setError(null);

            const params = new URLSearchParams({
                offset: offset.toString(),
                limit: LIMIT.toString(),
                search,
                sort_by: sortBy,
                sort_order: sortOrder,
                ...(selectedElection && { election_id: selectedElection }) // Filtre par élection
            });

            const api = getAxiosInstance();
            const res = await api.get(`/candidats/all?${params.toString()}`);
            const newData = res.data || [];

            setCandidats((prev) => (offset === 0 ? newData : [...prev, ...newData]));
            setHasMore(newData.length === LIMIT);
        } catch (err) {
            console.error(err);
            setError("Erreur lors du chargement des candidats.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCandidats();
    }, [offset, search, sortBy, sortOrder, selectedElection]);

    useEffect(() => {
        setOffset(0);
    }, [search, sortBy, sortOrder, selectedElection]);

    const getInitials = (prenom, nom) =>
        `${prenom?.charAt(0) ?? "?"}${nom?.charAt(0) ?? "?"}`.toUpperCase();

    const extractFilename = (filePath) => {
        if (!filePath || filePath === "string") return null;
        const parts = filePath.split(/[/\\]/);
        return parts[parts.length - 1];
    };

    const renderCandidatCard = (candidat, index) => (
        <Card
            key={candidat.candidat_id}
            ref={index === candidats.length - 1 ? lastCandidatElementRef : null}
            sx={{
                mb: 3,
                p: 2,
                display: "flex",
                flexDirection: "column",
                borderRadius: 4,
                boxShadow: theme.shadows[4],
                transition: "transform 0.3s ease, box-shadow 0.3s ease",
                "&:hover": { boxShadow: theme.shadows[8], transform: "translateY(-4px)" },
                backgroundColor: "#fff"
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                <Avatar
                    src={
                        candidat.image_path && candidat.image_path !== "string"
                            ? `${API_URL}/candidats/images/${extractFilename(candidat.image_path)}`
                            : undefined
                    }
                    alt={`${candidat.prenom} ${candidat.nom}`}
                    sx={{ width: 72, height: 72, fontSize: 28 }}
                >
                    {getInitials(candidat.prenom, candidat.nom)}
                </Avatar>

                <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" fontWeight={700} color="primary">
                        {candidat.prenom} {candidat.nom}
                    </Typography>
                    <Chip label={candidat.election?.titre || "Élection non spécifiée"} size="small" />
                </Box>
            </Box>

            <CardContent>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2, mt: 1.5 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <BadgeIcon color="action" />
                        <Typography variant="body2" color="text.secondary">CIN : {candidat.cin}</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <PhoneIcon color="action" />
                        <Typography variant="body2" color="text.secondary">Téléphone : {candidat.telephone}</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <BusinessIcon color="action" />
                        <Typography variant="body2" color="text.secondary">Profession : {candidat.profession}</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <PlaceIcon color="action" />
                        <Typography variant="body2" color="text.secondary">Adresse : {candidat.adresse}</Typography>
                    </Box>
                    <Divider sx={{ my: 1.5 }} />
                    <Typography variant="body2" mt={1} color="text.primary">
                        <strong>Programme électoral :</strong> {candidat.objectif || "Non spécifié"}
                    </Typography>
                </Box>
            </CardContent>
        </Card>
    );

    return (
        <Box sx={{ display: "flex", bgcolor: "#f9f9f9", minHeight: "100vh" }}>
            <Sidebar />
            <Box sx={{ flex: 1, p: 4 }}>
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 4,
                        flexWrap: "wrap",
                        gap: 2
                    }}
                >
                    <Box>
                        <Typography variant="h4" fontWeight={700} color="primary">
                            Gestion des Candidats
                        </Typography>
                        <Typography variant="body1" color="text.secondary">
                            Enregistrer et gérer les candidats aux élections
                        </Typography>
                    </Box>
                    <Button
                        variant="contained"
                        size="large"
                        startIcon={<AddIcon />}
                        onClick={() => navigate("/AddCandidat")}
                        sx={{
                            borderRadius: 3,
                            py: 1.3,
                            px: 3,
                            fontWeight: 600,
                            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                            boxShadow: `0 8px 25px ${alpha(theme.palette.primary.main, 0.3)}`,
                            "&:hover": {
                                transform: "translateY(-2px)",
                                boxShadow: `0 12px 35px ${alpha(theme.palette.primary.main, 0.4)}`
                            }
                        }}
                    >
                        Ajouter un candidat
                    </Button>
                </Box>

                {/* RECHERCHE + TRI + FILTRE ÉLECTION */}
                <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap" }}>
                    <TextField
                        label="Rechercher un candidat"
                        variant="outlined"
                        size="small"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        sx={{ flexGrow: 1, minWidth: 200 }}
                    />

                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel id="election-filter-label">Élection</InputLabel>
                        <Select
                            labelId="election-filter-label"
                            value={selectedElection}
                            label="Élection"
                            onChange={(e) => setSelectedElection(e.target.value)}
                        >
                            <MenuItem value="">Toutes</MenuItem>
                            {elections.map((e) => (
                                <MenuItem key={e.election_id} value={e.election_id}>
                                    {e.titre}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>


                    <FormControl size="small" sx={{ minWidth: 140 }}>
                        <InputLabel id="sort-order-label">Ordre</InputLabel>
                        <Select
                            labelId="sort-order-label"
                            value={sortOrder}
                            label="Ordre"
                            onChange={(e) => setSortOrder(e.target.value)}
                        >
                            <MenuItem value="asc">Ascendant</MenuItem>
                            <MenuItem value="desc">Descendant</MenuItem>
                        </Select>
                    </FormControl>

                </Box>

                {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

                <Box
                    ref={listContainerRef}
                    sx={{
                        maxHeight: "70vh",
                        overflowY: "auto",
                        pr: 1,
                        borderLeft: `4px solid ${theme.palette.primary.main}`,
                        backgroundColor: "#fff",
                        p: 2,
                        borderRadius: 2,
                        boxShadow: theme.shadows[1]
                    }}
                >
                    {candidats.map((candidat, index) => renderCandidatCard(candidat, index))}
                </Box>

                {loading && (
                    <Box sx={{ display: "flex", justifyContent: "center", my: 4 }}>
                        <CircularProgress />
                    </Box>
                )}

                {!hasMore && !loading && (
                    <Typography align="center" color="text.secondary" mt={4}>
                        Fin de la liste des candidats.
                    </Typography>
                )}
            </Box>
        </Box>
    );
}
