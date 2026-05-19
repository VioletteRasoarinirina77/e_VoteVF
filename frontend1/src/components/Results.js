import React, { useEffect, useMemo, useState } from "react";
import {
    Box,
    Typography,
    Paper,
    Card,
    CardContent,
    LinearProgress,
    Chip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Alert,
    Avatar,
    useTheme,
    alpha,
    Container,
    Stack,
    useMediaQuery,
    Fade,
    Grid,
    Drawer,
    IconButton,
} from "@mui/material";
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import {
    HowToVote,
    People,
    TrendingUp,
    BarChart as BarChartIcon,
    EmojiEvents,
    Schedule,
    CheckCircle,
    RadioButtonChecked,
    PauseCircle,
    Leaderboard,
    Menu as MenuIcon,
} from "@mui/icons-material";
import Sidebar from "./Sidebar";
import axios from "axios";

// ----------------------------------------------------------------------
// Configuration API
// ----------------------------------------------------------------------
const API_URL = "http://127.0.0.1:8000";
const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

// ----------------------------------------------------------------------
// Appels API (inchangés)
// ----------------------------------------------------------------------
export const getElections = async () => {
    try {
        const response = await api.get("/elections/");
        return response.data;
    } catch {
        const response = await api.get("/elections/all");
        return response.data;
    }
};

export const getResults = async (election_id) => {
    const response = await api.get(`/elections/${election_id}/results`);
    return response.data;
};

// ----------------------------------------------------------------------
// Palette de couleurs (thème clair)
// ----------------------------------------------------------------------
const COLORS = {
    primary: "#3b82f6",
    secondary: "#8b5cf6",
    success: "#10b981",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#06b6d4",
    gold: "#eab308",
    text: { primary: "#1e293b", secondary: "#64748b", disabled: "#94a3b8" },
    background: { default: "hsla(210, 40%, 98%, 0.58)", paper: "#ffffff" },
    border: "rgba(0,0,0,0.08)",
};
const PIE_COLORS = [
    "#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#eab308"
];
// ----------------------------------------------------------------------
// Composant badge de statut (inchangé)
// ----------------------------------------------------------------------
const StatutBadge = ({ statut }) => {
    const config = {
        en_cours: { label: "En cours", color: COLORS.success, icon: <RadioButtonChecked sx={{ fontSize: 14 }} /> },
        terminee: { label: "Terminée", color: COLORS.text.secondary, icon: <CheckCircle sx={{ fontSize: 14 }} /> },
        a_venir: { label: "À venir", color: COLORS.info, icon: <PauseCircle sx={{ fontSize: 14 }} /> },
    };
    const { label, color, icon } = config[statut] ?? {
        label: statut,
        color: COLORS.text.disabled,
        icon: null,
    };
    return (
        <Chip
            icon={icon}
            label={label}
            size="small"
            sx={{
                bgcolor: alpha(color, 0.12),
                color,
                fontWeight: 600,
                border: `1px solid ${alpha(color, 0.3)}`,
                borderRadius: 2,
            }}
        />
    );
};

// ----------------------------------------------------------------------
// Composant StatCard amélioré avec adaptation à la hauteur
// ----------------------------------------------------------------------
const StatCard = ({ icon, title, value, color, isWinner = false, compact = false }) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    return (
        <Card
            elevation={0}
            sx={{
                height: "100%",
                borderRadius: 4,
                background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${COLORS.background.paper} 100%)`,
                border: `1px solid ${alpha(color, 0.2)}`,
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
                "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: `0 12px 24px ${alpha(color, 0.15)}`,
                    borderColor: alpha(color, 0.4),
                },
                position: "relative",
                overflow: "visible",
            }}
        >
            {isWinner && (
                <Box
                    sx={{
                        position: "absolute",
                        top: -10,
                        right: -10,
                        bgcolor: COLORS.gold,
                        color: "#fff",
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: `2px solid ${COLORS.background.paper}`,
                        boxShadow: `0 4px 12px ${alpha(COLORS.gold, 0.4)}`,
                        zIndex: 1,
                    }}
                >
                    <EmojiEvents sx={{ fontSize: 20 }} />
                </Box>
            )}
            <CardContent sx={{ p: compact ? { xs: 1.5, sm: 2 } : { xs: 2.5, sm: 3 } }}>
                <Stack direction="row" alignItems="center" spacing={compact ? 1 : 2}>
                    <Avatar
                        sx={{
                            bgcolor: alpha(color, 0.12),
                            color,
                            width: compact ? { xs: 36, sm: 44 } : { xs: 48, sm: 56 },
                            height: compact ? { xs: 36, sm: 44 } : { xs: 48, sm: 56 },
                            borderRadius: 3,
                        }}
                    >
                        {React.cloneElement(icon, { sx: { fontSize: compact ? { xs: 18, sm: 22 } : { xs: 24, sm: 28 } } })}
                    </Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                            variant={compact ? "body1" : "h5"}
                            fontWeight={800}
                            color={color}
                            noWrap
                            sx={{ lineHeight: 1.2, mb: 0.5 }}
                        >
                            {value}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" fontWeight={500} fontSize={compact ? "0.7rem" : "inherit"}>
                            {title}
                        </Typography>
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
};

// ----------------------------------------------------------------------
// Composant principal
// ----------------------------------------------------------------------
const Results = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));
    // Media query sur la hauteur de l'écran pour un affichage plus compact
    const isShortScreen = useMediaQuery("(max-height: 700px)");
    // État pour le drawer mobile
    const [mobileOpen, setMobileOpen] = useState(false);

    const [elections, setElections] = useState([]);
    const [selectedElection, setSelectedElection] = useState("");
    const [resultsData, setResultsData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedCandidat, setSelectedCandidat] = useState(null);

    // Charger les élections
    useEffect(() => {
        const loadElections = async () => {
            setLoading(true);
            try {
                const data = await getElections();
                setElections(data);
                setError(null);
            } catch (err) {
                setError(err.response?.data?.detail || err.message || "Erreur lors du chargement des élections");
            } finally {
                setLoading(false);
            }
        };
        loadElections();
    }, []);

    // Charger les résultats
    useEffect(() => {
        if (!selectedElection) {
            setResultsData(null);
            setSelectedCandidat(null);
            return;
        }

        const loadResults = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await getResults(selectedElection);
                setResultsData(data);
            } catch (err) {
                setError(err.response?.data?.detail || err.message || "Erreur lors du chargement des résultats");
                setResultsData(null);
            } finally {
                setLoading(false);
            }
        };
        loadResults();
    }, [selectedElection]);

    // Données dérivées
    const results = useMemo(() => {
        if (!resultsData?.candidats) return [];
        return [...resultsData.candidats].sort((a, b) => (a.rang ?? 0) - (b.rang ?? 0));
    }, [resultsData]);

    const totalVotes = resultsData?.total_votes ?? 0;
    const totalElecteurs = resultsData?.total_electeurs ?? 0;
    const tauxParticipation = resultsData?.taux_participation ?? null;
    const gagnant = resultsData?.gagnant ?? null;
    const statut = resultsData?.statut ?? null;

    const timeRemaining = useMemo(() => {
        const end = resultsData?.date_fin ?? null;
        if (!end) return null;
        const remainMs = new Date(end).getTime() - Date.now();
        if (remainMs <= 0) return "Terminée";
        const hours = Math.floor(remainMs / (1000 * 60 * 60));
        const mins = Math.floor((remainMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${mins}m`;
    }, [resultsData]);

    const chartData = useMemo(() => {
        return results.map((c) => ({
            name: `${c.nom ?? ""} ${c.prenom ?? ""}`.trim(),
            votes: c.vote_count ?? 0,
        }));
    }, [results]);

    // Fonction pour fermer le drawer mobile lors d'un clic sur un lien
    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const handleSidebarLinkClick = () => {
        if (isMobile) {
            setMobileOpen(false);
        }
    };

    return (
        <Box sx={{ display: "flex", height: "100vh", overflow: "hidden", bgcolor: COLORS.background.default }}>
            {/* Sidebar pour desktop */}
            {!isMobile && <Sidebar />}

            {/* Drawer pour mobile */}
            <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={handleDrawerToggle}
                ModalProps={{ keepMounted: true }} // Meilleure performance sur mobile
                sx={{
                    display: { xs: "block", md: "none" },
                    "& .MuiDrawer-paper": { boxSizing: "border-box", width: 240 },
                }}
            >
                <Sidebar onLinkClick={handleSidebarLinkClick} />
            </Drawer>

            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    height: "100vh",
                    overflowY: "auto",
                    p: isShortScreen ? { xs: 1, sm: 2, md: 3 } : { xs: 2, sm: 3, md: 4 },
                    transition: theme.transitions.create(["margin", "width"], {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.leavingScreen,
                    }),
                }}
            >
                <Container maxWidth="xl" disableGutters>
                    {/* En-tête avec bouton menu mobile */}
                    <Box sx={{ display: "flex", alignItems: "center", mb: isShortScreen ? 2 : 4 }}>
                        {isMobile && (
                            <IconButton
                                color="inherit"
                                aria-label="open drawer"
                                edge="start"
                                onClick={handleDrawerToggle}
                                sx={{ mr: 2 }}
                            >
                                <MenuIcon />
                            </IconButton>
                        )}
                        <Box>
                            <Typography
                                variant={isMobile ? "h5" : "h4"}
                                fontWeight={800}
                                sx={{
                                    background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.secondary})`,
                                    WebkitBackgroundClip: "text",
                                    WebkitTextFillColor: "transparent",
                                    mb: 0.5,
                                    fontSize: isShortScreen ? "1.5rem" : undefined,
                                }}
                            >
                                📊 Résultats des élections
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Suivez en temps réel les résultats et la participation
                            </Typography>
                        </Box>
                    </Box>

                    {/* Barre de contrôle */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: isShortScreen ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 3 },
                            mb: isShortScreen ? 2 : 4,
                            borderRadius: 4,
                            border: `1px solid ${COLORS.border}`,
                            display: "flex",
                            flexDirection: { xs: "column", sm: "row" },
                            alignItems: "center",
                            gap: 2,
                            bgcolor: COLORS.background.paper,
                        }}
                    >
                        <FormControl sx={{ minWidth: { xs: "100%", sm: 300 } }} size="small">
                            <InputLabel>Choisir une élection</InputLabel>
                            <Select
                                value={selectedElection}
                                label="Choisir une élection"
                                onChange={(e) => {
                                    setSelectedElection(e.target.value);
                                    setSelectedCandidat(null);
                                }}
                                sx={{
                                    borderRadius: 2,
                                    "& .MuiOutlinedInput-notchedOutline": { borderColor: COLORS.border },
                                    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: COLORS.primary },
                                }}
                            >
                                <MenuItem value="">
                                    <em>Aucune</em>
                                </MenuItem>
                                {elections.map((ev) => (
                                    <MenuItem key={ev.election_id ?? ev.id} value={ev.election_id ?? ev.id}>
                                        {ev.titre ?? ev.title}
                                        {ev.date_debut && ` (${new Date(ev.date_debut).toLocaleDateString("fr-FR")})`}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <Box sx={{ flex: 1 }} />

                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {statut && <StatutBadge statut={statut} />}
                            {totalVotes > 0 && (
                                <Chip
                                    icon={<HowToVote />}
                                    label={`${totalVotes.toLocaleString()} vote${totalVotes > 1 ? "s" : ""}`}
                                    variant="outlined"
                                    sx={{ borderRadius: 2 }}
                                />
                            )}
                            {tauxParticipation != null && (
                                <Chip
                                    icon={<People />}
                                    label={`${tauxParticipation.toFixed(1)}% participation`}
                                    variant="outlined"
                                    sx={{ borderRadius: 2 }}
                                />
                            )}
                            {gagnant && (
                                <Chip
                                    icon={<EmojiEvents />}
                                    label={`En tête : ${gagnant.nom ?? ""} ${gagnant.prenom ?? ""}`.trim()}
                                    color="warning"
                                    variant="filled"
                                    sx={{ borderRadius: 2, fontWeight: 600 }}
                                />
                            )}
                        </Stack>
                    </Paper>

                    {/* Gestion des erreurs et chargement */}
                    {error && (
                        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
                            {error}
                        </Alert>
                    )}

                    {loading && (
                        <LinearProgress
                            sx={{
                                mb: 3,
                                height: 6,
                                borderRadius: 3,
                                bgcolor: alpha(COLORS.primary, 0.12),
                                "& .MuiLinearProgress-bar": {
                                    borderRadius: 3,
                                    background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.secondary})`,
                                },
                            }}
                        />
                    )}

                    {/* État : aucune élection sélectionnée */}
                    {!selectedElection && !loading && (
                        <Paper
                            elevation={0}
                            sx={{
                                p: isShortScreen ? 4 : 6,
                                textAlign: "center",
                                borderRadius: 4,
                                border: `1px dashed ${COLORS.border}`,
                                bgcolor: COLORS.background.paper,
                            }}
                        >
                            <HowToVote sx={{ fontSize: isShortScreen ? 48 : 72, color: alpha(COLORS.primary, 0.2), mb: 2 }} />
                            <Typography variant="h6" color="text.secondary" gutterBottom>
                                Aucune élection sélectionnée
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Veuillez choisir une élection dans la liste ci-dessus pour visualiser les résultats.
                            </Typography>
                        </Paper>
                    )}

                    {/* Contenu principal */}
                    {selectedElection && resultsData && (
                        <Fade in timeout={500}>
                            <Box>
                                {/* Cartes de statistiques */}
                                <Grid container spacing={isShortScreen ? 2 : 3} sx={{ mb: isShortScreen ? 2 : 4 }}>
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <StatCard
                                            icon={<HowToVote />}
                                            title="Votes exprimés"
                                            value={totalVotes.toLocaleString()}
                                            color={COLORS.primary}
                                            compact={isShortScreen}
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <StatCard
                                            icon={<People />}
                                            title={`Participation (${totalElecteurs.toLocaleString()} électeurs)`}
                                            value={tauxParticipation != null ? `${tauxParticipation.toFixed(1)}%` : "N/A"}
                                            color={COLORS.success}
                                            compact={isShortScreen}
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <StatCard
                                            icon={<TrendingUp />}
                                            title="Candidat en tête"
                                            value={gagnant ? `${gagnant.nom ?? ""} ${gagnant.prenom ?? ""}`.trim() : "—"}
                                            color={COLORS.primary}
                                            isWinner={!!gagnant}
                                            compact={isShortScreen}
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                        <StatCard
                                            icon={<Schedule />}
                                            title="Temps restant"
                                            value={timeRemaining ?? "N/A"}
                                            color={COLORS.secondary}
                                            compact={isShortScreen}
                                        />
                                    </Grid>
                                </Grid>

                                {/* Tableau et graphique */}
                                <Grid container spacing={isShortScreen ? 2 : 3}>
                                    {/* Tableau des résultats */}
                                    <Grid size={{ xs: 12, lg: 7 }}>
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: isShortScreen ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 3 },
                                                borderRadius: 4,
                                                border: `1px solid ${COLORS.border}`,
                                                bgcolor: "hsla(218, 29%, 95%, 0.90)",
                                                height: "100%",
                                                display: "flex",
                                                flexDirection: "column",
                                                marginTop: isShortScreen ? "2%" : "6%",
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: isShortScreen ? 1 : 3 }}>
                                                <Leaderboard color="primary" />
                                                <Typography variant="h6" fontWeight={700} fontSize={isShortScreen ? "1rem" : "1.25rem"}>
                                                    Résultats détaillés
                                                </Typography>
                                            </Stack>

                                            {results.length > 0 ? (
                                                <TableContainer sx={{ flex: 1, overflow: "auto", maxHeight: isShortScreen ? "250px" : "400px" }}>
                                                    <Table size="small" stickyHeader>
                                                        <TableHead>
                                                            <TableRow>
                                                                <TableCell sx={{ fontWeight: 600 }}>Rang</TableCell>
                                                                <TableCell sx={{ fontWeight: 600 }}>Candidat</TableCell>
                                                                <TableCell align="center" sx={{ fontWeight: 600 }}>
                                                                    Votes
                                                                </TableCell>
                                                                <TableCell align="center" sx={{ fontWeight: 600 }}>
                                                                    %
                                                                </TableCell>
                                                                <TableCell sx={{ fontWeight: 600 }}>Progression</TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {results.map((c, index) => (
                                                                <TableRow
                                                                    key={c.candidat_id ?? index}
                                                                    hover
                                                                    selected={selectedCandidat?.candidat_id === c.candidat_id}
                                                                    onClick={() =>
                                                                        setSelectedCandidat(
                                                                            selectedCandidat?.candidat_id === c.candidat_id
                                                                                ? null
                                                                                : c
                                                                        )
                                                                    }
                                                                    sx={{
                                                                        cursor: "pointer",
                                                                        transition: "background-color 0.2s",
                                                                        "&.Mui-selected": {
                                                                            bgcolor: alpha(COLORS.primary, 0.08),
                                                                            "&:hover": { bgcolor: alpha(COLORS.primary, 0.12) },
                                                                        },
                                                                    }}
                                                                >
                                                                    <TableCell>
                                                                        {index === 0 ? (
                                                                            <EmojiEvents
                                                                                sx={{ color: COLORS.primary, fontSize: 22 }}
                                                                            />
                                                                        ) : (
                                                                            <Typography
                                                                                variant="body2"
                                                                                color="text.secondary"
                                                                                fontWeight={600}
                                                                            >
                                                                                #{c.rang ?? index + 1}
                                                                            </Typography>
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <Typography
                                                                            fontWeight={index === 0 ? 700 : 500}
                                                                            variant="body2"
                                                                        >
                                                                            {`${c.nom ?? ""} ${c.prenom ?? ""}`.trim()}
                                                                        </Typography>
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Chip
                                                                            label={(c.vote_count ?? 0).toLocaleString()}
                                                                            size="small"
                                                                            variant="outlined"
                                                                            sx={{ fontWeight: 600, minWidth: 50 }}
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Typography variant="body2" fontWeight={500}>
                                                                            {(c.percentage ?? 0).toFixed(1)}%
                                                                        </Typography>
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                                            <LinearProgress
                                                                                variant="determinate"
                                                                                value={Math.min(c.percentage ?? 0, 100)}
                                                                                sx={{
                                                                                    flex: 1,
                                                                                    height: 6,
                                                                                    borderRadius: 4,
                                                                                    bgcolor: alpha(COLORS.primary, 0.12),
                                                                                    "& .MuiLinearProgress-bar": {
                                                                                        borderRadius: 4,
                                                                                        bgcolor: index === 0 ? COLORS.primary : COLORS.primary,
                                                                                    },
                                                                                }}
                                                                            />
                                                                            <Typography
                                                                                variant="body2"
                                                                                sx={{ minWidth: 35, fontWeight: 500 }}
                                                                            >
                                                                                {Math.round(c.percentage ?? 0)}%
                                                                            </Typography>
                                                                        </Box>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            ) : (
                                                <Box sx={{ textAlign: "center", py: 5 }}>
                                                    <Typography color="text.secondary">
                                                        Aucun vote enregistré pour cette élection.
                                                    </Typography>
                                                </Box>
                                            )}
                                        </Paper>
                                    </Grid>

                                    {/* Graphique */}
                                    <Grid size={{ xs: 12, lg: 5 }}>
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: isShortScreen ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 3 },
                                                borderRadius: 4,
                                                border: `1px solid ${COLORS.border}`,
                                                bgcolor: "hsla(218, 29%, 95%, 0.90)",
                                                height: "100%",
                                                display: "flex",
                                                flexDirection: "column",
                                                marginTop: isShortScreen ? "3%" : "8%",
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: isShortScreen ? 1 : 3 }}>
                                                <BarChartIcon color="success" />
                                                <Typography variant="h6" fontWeight={700} fontSize={isShortScreen ? "1rem" : "1.25rem"}>
                                                    Répartition des votes
                                                </Typography>
                                            </Stack>

                                            {chartData.length > 0 ? (
                                                <Box sx={{ flex: 1, minHeight: isShortScreen ? 200 : 280 }}>
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie
                                                                data={chartData}
                                                                cx="50%"
                                                                cy="50%"
                                                                labelLine={false}
                                                                label={(entry) => isShortScreen ? null : `${entry.name}: ${entry.votes}`}
                                                                outerRadius={isShortScreen ? 60 : 80}
                                                                fill="#8884d8"
                                                                dataKey="votes"
                                                            >
                                                                {chartData.map((entry, index) => (
                                                                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                                ))}
                                                            </Pie>
                                                            <Tooltip
                                                                contentStyle={{
                                                                    borderRadius: 12,
                                                                    border: `1px solid ${COLORS.border}`,
                                                                    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                                                                }}
                                                                formatter={(value) => [`${value} vote${value > 1 ? "s" : ""}`, "Total"]}
                                                            />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </Box>
                                            ) : (
                                                <Box sx={{ textAlign: "center", py: 6 }}>
                                                    <Typography color="text.secondary">Aucune donnée à afficher</Typography>
                                                </Box>
                                            )}
                                        </Paper>
                                    </Grid>
                                </Grid>
                            </Box>
                        </Fade>
                    )}
                </Container>
            </Box>
        </Box>
    );
};

export default Results;