import React, { useEffect, useState, useCallback } from "react";
import {
    Box, Typography, Grid, Avatar, CircularProgress,
    Divider, Table, TableHead, TableRow, TableCell, TableBody,
    IconButton, Menu, MenuItem, Button,
} from "@mui/material";
import Sidebar from "./Sidebar";
import PersonIcon from "@mui/icons-material/Person";
import HowToVoteIcon from "@mui/icons-material/HowToVote";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import EventIcon from "@mui/icons-material/Event";
import GroupIcon from "@mui/icons-material/Group";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import AssessmentIcon from "@mui/icons-material/Assessment";
import RefreshIcon from "@mui/icons-material/Refresh";
import ArrowLeftIcon from "@mui/icons-material/ArrowBack";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import axios from "axios";
import {
    PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

// ── API ──────────────────────────────────────────────────────────────────────
const API_URL = "http://127.0.0.1:8000";
const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers["Authorization"] = `Bearer ${token}`;
    return config;
}, (error) => Promise.reject(error));
api.interceptors.response.use((r) => r, (error) => {
    if (error.response?.status === 401) { localStorage.removeItem("token"); window.location.href = "/login"; }
    return Promise.reject(error);
});

// ── Couleurs ───────────────────────────────────────────────────────────────────
const BG = "#f0f2f8";
const SURFACE = "#ffffff";
const BORDER = "rgba(0,0,0,0.07)";
const TEXT = "#1a2035";
const MUTED = "#8a93a8";
const BLUE = "#4361ee";
const PURPLE = "#7c3aed";
const TEAL = "#0ea5e9";
const GREEN = "#10b981";
const RED = "#ef4444";
const ORANGE = "#f97316";

const PIE_COLORS = [BLUE, TEAL, GREEN, PURPLE, ORANGE, RED];

// ── API Calls (adaptées aux données anonymes) ─────────────────────────────────
const getUsersCount = async () => (await api.get("/users/count")).data;
// Dans AdminDashboard.jsx, remplacer getVotesCount par :

const getVotesCount = async () => {
    try {
        const response = await api.get("/votes/count");
        return { count: response.data.count || 0 };
    } catch (error) {
        console.error("Erreur récupération nombre de votes:", error);
        return { count: 0 };
    }
};
const getAllElections = async () => (await api.get("/elections/all")).data;
const getElectionResults = async (id) => (await api.get(`/votes/${id}/results-anonymes`)).data;

// ── Status helper ────────────────────────────────────────────────────────────
function getStatus(e) {
    const now = new Date(), debut = new Date(e.date_debut), fin = new Date(e.date_fin);
    if (now >= debut && now <= fin) return { label: "En cours", color: GREEN, bg: "#ecfdf5", dot: GREEN };
    if (now > fin) return { label: "Terminée", color: MUTED, bg: "#f1f5f9", dot: MUTED };
    return { label: "À venir", color: BLUE, bg: "#eef2ff", dot: BLUE };
}




// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ item, value, index }) {
    return (
        <Box sx={{
            bgcolor: SURFACE,
            border: `1px solid ${BORDER}`,
            borderRadius: "20px",
            p: 2.5,
            display: "flex",
            alignItems: "center",
            gap: 2,
            transition: "all 0.25s ease",
            cursor: "default",
            "&:hover": {
                transform: "translateY(-3px)",
                boxShadow: `0 12px 32px ${item.color}20`,
                borderColor: `${item.color}30`,
            },
        }}>
            <Box sx={{
                width: 48, height: 48,
                borderRadius: "14px",
                bgcolor: item.bg,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: item.color, flexShrink: 0,
                "& svg": { fontSize: 22 },
            }}>
                {item.icon}
            </Box>
            <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ color: MUTED, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, mb: 0.3 }}>
                    {item.label}
                </Typography>
                <Typography sx={{ color: TEXT, fontSize: 28, fontWeight: 800, fontFamily: "'Sora', sans-serif", lineHeight: 1, letterSpacing: -1 }}>
                    {value.toLocaleString()}
                </Typography>
            </Box>
        </Box>
    );
}

// ── Participation Bar ─────────────────────────────────────────────────────────
function ParticipationBar({ votes, total }) {
    const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
    return (
        <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1.5 }}>
                <Typography sx={{ color: TEXT, fontWeight: 700, fontSize: 14 }}>Taux de participation</Typography>
                <Typography sx={{ color: BLUE, fontWeight: 800, fontSize: 20, fontFamily: "'Sora', sans-serif" }}>{pct}%</Typography>
            </Box>
            <Box sx={{ height: 10, bgcolor: "#eef2ff", borderRadius: 5, overflow: "hidden" }}>
                <Box sx={{
                    height: "100%", width: `${pct}%`,
                    background: `linear-gradient(90deg, ${BLUE}, ${PURPLE})`,
                    borderRadius: 5,
                    transition: "width 1s ease",
                }} />
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1 }}>
                <Typography sx={{ color: MUTED, fontSize: 12 }}>{total.toLocaleString()} inscrits</Typography>
            </Box>
        </Box>
    );
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    return (
        <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 2, px: 2, py: 1.5, boxShadow: "0 8px 24px rgba(0,0,0,0.1)" }}>
            <Typography sx={{ color: payload[0].payload.fill || BLUE, fontWeight: 700, fontSize: 13 }}>
                {payload[0].name}: <strong>{payload[0].value} votes</strong>
            </Typography>
        </Box>
    );
};

// ── Main Component ────────────────────────────────────────────────────────────
export default function AdminDashboard() {
    const username = localStorage.getItem("username");

    const [stats, setStats] = useState({ electeurs: 0, votes: 0, restants: 0, elections: 0, candidats: 0 });
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState("dashboard");
    const [selectedElection, setSelectedElection] = useState(null);
    const [resultsData, setResultsData] = useState(null);
    const [loadingResults, setLoadingResults] = useState(false);
    const [resultsError, setResultsError] = useState(null);
    const [anchorEl, setAnchorEl] = useState(null);
    const [menuElection, setMenuElection] = useState(null);

    const fetchStats = useCallback(async () => {
        setLoading(true);
        try {
            const [usersRes, votesRes, electionsRes] = await Promise.all([
                getUsersCount(), getVotesCount(), getAllElections(),
            ]);
            const total = usersRes.count;
            const votes = votesRes.count;
            const totalCandidats = electionsRes.reduce((acc, e) => acc + (e.candidats_count || 0), 0);
            setStats({
                electeurs: total,
                votes,
                restants: Math.max(total - votes, 0),
                elections: electionsRes.length,
                candidats: totalCandidats,
            });
            setElections(electionsRes);
        } catch (err) {
            console.error("Erreur chargement stats:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchStats(); }, [fetchStats]);

    const openMenu = (e, election) => { setAnchorEl(e.currentTarget); setMenuElection(election); };
    const closeMenu = () => { setAnchorEl(null); setMenuElection(null); };

    const handleViewResults = async () => {
        if (!menuElection) return;
        closeMenu();
        setLoadingResults(true);
        setResultsError(null);
        setResultsData(null);
        setSelectedElection(menuElection);
        setView("results");
        try {
            const data = await getElectionResults(menuElection.election_id);
            console.log("✅ Résultats API (anonymes):", data);

            // Adapter les données au format attendu par le composant
            if (data && data.candidats) {
                setResultsData({
                    candidats: data.candidats.map(c => ({
                        ...c,
                        // S'assurer que les noms sont disponibles
                        nom_complet: `${c.prenom} ${c.nom}`,
                        // Ajouter un rang si non présent
                        rang: c.rang || (data.candidats.findIndex(c2 => c2.candidat_id === c.candidat_id) + 1)
                    })),
                    total_votes: data.total_votes || 0,
                    taux_participation: data.taux_participation || 0,
                    total_electeurs: data.total_electeurs || 0,
                    gagnant: data.candidats?.length > 0 ? {
                        ...data.candidats[0],
                        nom_complet: `${data.candidats[0].prenom} ${data.candidats[0].nom}`
                    } : null,
                    titre: data.titre || menuElection.titre,
                    statut: data.statut || null,
                    anonymity_proof: data.anonymity_proof,
                    results_are_anonymous: data.results_are_anonymous
                });
            } else {
                setResultsError("Format de réponse inattendu.");
            }
        } catch (err) {
            console.error("❌ Erreur résultats:", err);
            setResultsError(
                err?.response?.data?.detail || "Impossible de charger les résultats."
            );
        } finally {
            setLoadingResults(false);
        }
    };

    const activeElections = elections.filter(e => {
        const now = new Date();
        return now >= new Date(e.date_debut) && now <= new Date(e.date_fin);
    });

    const STATS_CONFIG = [
        { key: "electeurs", label: "Électeurs inscrits", icon: <PersonIcon />, color: BLUE, bg: "#eef2ff" },
        { key: "elections", label: "Élections actives", icon: <EventIcon />, color: PURPLE, bg: "#f5f3ff" },
        { key: "candidats", label: "Total candidats", icon: <GroupIcon />, color: TEAL, bg: "#f0f9ff" },
    ];

    return (
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>
            <Box sx={{ display: "flex", height: "100vh", overflow: "hidden", bgcolor: BG, fontFamily: "'DM Sans', sans-serif" }}>
                <Sidebar />

                <Box sx={{ display: "flex", flexDirection: "column", flexGrow: 1, height: "100vh", overflow: "hidden" }}>

                    {/* Topbar */}
                    <Box sx={{
                        display: "flex", alignItems: "center", gap: 2,
                        px: 4, py: 2, bgcolor: SURFACE,
                        borderBottom: `1px solid ${BORDER}`,
                        boxShadow: "0 1px 0 rgba(0,0,0,0.05)", zIndex: 100, flexShrink: 0,
                    }}>
                        <Box sx={{
                            width: 34, height: 34, borderRadius: "10px",
                            background: `linear-gradient(135deg, ${BLUE}, ${PURPLE})`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                            <HowToVoteIcon sx={{ fontSize: 17, color: "#fff" }} />
                        </Box>
                        <Typography sx={{ color: TEXT, fontWeight: 800, fontSize: 15, fontFamily: "'Sora', sans-serif", letterSpacing: -0.3 }}>
                            VoteAdmin
                        </Typography>
                        <Box sx={{ flexGrow: 1 }} />

                        {/* Indicateur d'anonymat */}
                        <Box sx={{
                            px: 1.5, py: 0.5, borderRadius: "20px",
                            bgcolor: "#ecfdf5", color: GREEN,
                            fontSize: 11, fontWeight: 600,
                            display: "flex", alignItems: "center", gap: 0.5,
                        }}>
                            <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: GREEN }} />
                            Données anonymisées
                        </Box>

                        <Button
                            onClick={fetchStats}
                            startIcon={<RefreshIcon sx={{ fontSize: 15 }} />}
                            sx={{
                                color: MUTED, fontSize: 12, fontWeight: 600,
                                border: `1px solid ${BORDER}`, borderRadius: "10px",
                                px: 2, py: 0.7, textTransform: "none",
                                "&:hover": { bgcolor: BG, color: TEXT },
                            }}
                        >
                            Actualiser
                        </Button>
                        <Box sx={{
                            display: "flex", alignItems: "center", gap: 1.2,
                            bgcolor: BG, border: `1px solid ${BORDER}`,
                            borderRadius: "40px", px: 1.5, py: 0.6,
                        }}>
                            <Avatar sx={{ width: 26, height: 26, fontSize: 12, fontWeight: 700, background: `linear-gradient(135deg, ${BLUE}, ${PURPLE})` }}>
                                {username?.charAt(0)?.toUpperCase() || "A"}
                            </Avatar>
                            <Typography sx={{ color: TEXT, fontSize: 13, fontWeight: 600, pr: 0.5 }}>
                                {username || "Admin"}
                            </Typography>
                        </Box>
                    </Box>

                    {/* Scrollable body */}
                    <Box sx={{
                        flex: 1, overflowY: "auto", p: { xs: 3, md: 4 },
                        "&::-webkit-scrollbar": { width: 5 },
                        "&::-webkit-scrollbar-track": { background: "transparent" },
                        "&::-webkit-scrollbar-thumb": { background: "rgba(0,0,0,0.10)", borderRadius: 4 },
                    }}>

                        {loading ? (
                            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: 300 }}>
                                <CircularProgress sx={{ color: BLUE }} size={38} thickness={3} />
                            </Box>
                        ) : view === "dashboard" ? (
                            <>
                                <Box sx={{ mb: 4 }}>
                                    <Typography sx={{ color: TEXT, fontSize: 24, fontWeight: 800, fontFamily: "'Sora', sans-serif", letterSpacing: -0.6, lineHeight: 1 }}>
                                        Tableau de bord
                                    </Typography>
                                    <Typography sx={{ color: MUTED, fontSize: 13, mt: 0.5 }}>
                                        Vue d'ensemble des activités électorales (données anonymisées)
                                    </Typography>
                                </Box>

                                {/* Stats Grid */}
                                <Grid container spacing={2} sx={{ mb: 3 }}>
                                    {STATS_CONFIG.map((item, i) => (
                                        <Grid item xs={12} sm={6} md={4} lg={2.4} key={item.key}>
                                            <StatCard item={item} value={stats[item.key]} index={i} />
                                        </Grid>
                                    ))}
                                </Grid>



                                {/* Elections table */}
                                <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", overflow: "hidden" }}>
                                    <Box sx={{ px: 3, py: 2.5, borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <Typography sx={{ color: TEXT, fontWeight: 700, fontSize: 15 }}>
                                            Toutes les élections
                                        </Typography>
                                        <Box sx={{
                                            px: 1.5, py: 0.3, borderRadius: "20px",
                                            bgcolor: "#eef2ff", color: BLUE,
                                            fontSize: 12, fontWeight: 700,
                                            border: `1px solid ${BLUE}20`,
                                        }}>
                                            {elections.length} total
                                        </Box>
                                    </Box>

                                    <Table>
                                        <TableHead>
                                            <TableRow>
                                                {["Titre", "Date début", "Date fin", "Candidats", "Statut", ""].map((h, i) => (
                                                    <TableCell key={i} align={i >= 3 ? "center" : "left"} sx={{
                                                        color: MUTED, fontSize: 13, fontWeight: 700,
                                                        letterSpacing: 0.6, textTransform: "uppercase",
                                                        py: 1.5, px: 3, bgcolor: "#fafbff",
                                                        borderBottom: `1px solid ${BORDER}`,
                                                    }}>
                                                        {h}
                                                    </TableCell>
                                                ))}
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {elections.map((e) => {
                                                const s = getStatus(e);
                                                return (
                                                    <TableRow key={e.election_id} sx={{
                                                        "& td": { borderBottom: `1px solid ${BORDER}`, py: 1.8, px: 3 },
                                                        "&:last-child td": { borderBottom: "none" },
                                                        "&:hover": { bgcolor: "#fafbff" },
                                                        transition: "background 0.15s",
                                                    }}>
                                                        <TableCell>
                                                            <Typography sx={{ color: TEXT, fontWeight: 600, fontSize: 14 }}>{e.titre}</Typography>
                                                        </TableCell>
                                                        <TableCell sx={{ color: MUTED, fontSize: 13 }}>
                                                            {new Date(e.date_debut).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                                                        </TableCell>
                                                        <TableCell sx={{ color: MUTED, fontSize: 13 }}>
                                                            {new Date(e.date_fin).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                                                        </TableCell>
                                                        <TableCell align="center">
                                                            <Box sx={{
                                                                display: "inline-flex", alignItems: "center", justifyContent: "center",
                                                                width: 32, height: 32, borderRadius: "50%",
                                                                bgcolor: "#eef2ff", color: BLUE, fontWeight: 800, fontSize: 13,
                                                            }}>
                                                                {e.candidats_count || 0}
                                                            </Box>
                                                        </TableCell>
                                                        <TableCell align="center">
                                                            <Box sx={{
                                                                display: "inline-flex", alignItems: "center", gap: 0.7,
                                                                px: 1.5, py: 0.4, borderRadius: "20px",
                                                                bgcolor: s.bg, color: s.color,
                                                                fontSize: 12, fontWeight: 700,
                                                                border: `1px solid ${s.color}22`,
                                                            }}>
                                                                <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: s.dot }} />
                                                                {s.label}
                                                            </Box>
                                                        </TableCell>
                                                        <TableCell align="center">
                                                            <IconButton
                                                                onClick={(ev) => openMenu(ev, e)}
                                                                sx={{
                                                                    color: MUTED, width: 30, height: 30, borderRadius: "8px",
                                                                    "&:hover": { bgcolor: BG, color: TEXT },
                                                                }}
                                                            >
                                                                <MoreVertIcon sx={{ fontSize: 17 }} />
                                                            </IconButton>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                            {elections.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: MUTED, borderBottom: "none" }}>
                                                        Aucune élection trouvée
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </Box>
                            </>
                        ) : (
                            /* Results view */
                            <>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 4 }}>
                                    <IconButton
                                        onClick={() => { setView("dashboard"); setSelectedElection(null); setResultsData(null); setResultsError(null); }}
                                        sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "12px", width: 38, height: 38, color: MUTED, "&:hover": { bgcolor: BG, color: TEXT } }}
                                    >
                                        <ArrowLeftIcon sx={{ fontSize: 19 }} />
                                    </IconButton>
                                    <Box>
                                        <Typography sx={{ color: TEXT, fontWeight: 800, fontSize: 22, fontFamily: "'Sora', sans-serif", letterSpacing: -0.5, lineHeight: 1 }}>
                                            {resultsData?.titre || selectedElection?.titre}
                                        </Typography>
                                        <Typography sx={{ color: MUTED, fontSize: 13, mt: 0.3 }}>
                                            {resultsData ? `${resultsData.total_votes} vote${resultsData.total_votes !== 1 ? "s" : ""} exprimé${resultsData.total_votes !== 1 ? "s" : ""} · Participation ${resultsData.taux_participation}%` : "Résultats de l'élection"}
                                            {resultsData?.results_are_anonymous && (
                                                <span style={{ marginLeft: 8, color: GREEN, fontSize: 11 }}>🔒 Données anonymisées</span>
                                            )}
                                        </Typography>
                                    </Box>
                                </Box>

                                {loadingResults ? (
                                    <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                                        <CircularProgress sx={{ color: BLUE }} size={70} thickness={3} />
                                    </Box>
                                ) : resultsError ? (
                                    <Box sx={{ bgcolor: SURFACE, border: `1px solid #fecaca`, borderRadius: "20px", py: 8, textAlign: "center" }}>
                                        <AssessmentIcon sx={{ fontSize: 44, color: RED, opacity: 0.4, mb: 2 }} />
                                        <Typography sx={{ color: RED, fontWeight: 600 }}>{resultsError}</Typography>
                                        <Typography sx={{ color: MUTED, fontSize: 12, mt: 1 }}>Vérifiez la console pour plus de détails.</Typography>
                                    </Box>
                                ) : !resultsData || resultsData.candidats?.length === 0 ? (
                                    <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", py: 8, textAlign: "center" }}>
                                        <AssessmentIcon sx={{ fontSize: 44, color: MUTED, opacity: 0.3, mb: 2 }} />
                                        <Typography sx={{ color: MUTED }}>Aucun résultat disponible pour cette élection.</Typography>
                                        <Typography sx={{ color: MUTED, fontSize: 12, mt: 0.5 }}>Il n'y a peut-être aucun vote enregistré.</Typography>
                                    </Box>
                                ) : (
                                    <>
                                        {/* Winner banner */}
                                        {resultsData.gagnant && (
                                            <Box sx={{
                                                mb: 3, p: 3, borderRadius: "20px",
                                                background: `linear-gradient(135deg, ${BLUE}10, ${PURPLE}10)`,
                                                border: `1px solid ${BLUE}20`,
                                                display: "flex", alignItems: "center", gap: 3, flexWrap: "wrap",
                                            }}>
                                                <Box sx={{
                                                    width: 52, height: 52, borderRadius: "16px",
                                                    background: `linear-gradient(135deg, ${BLUE}, ${PURPLE})`,
                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                    boxShadow: `0 6px 20px ${BLUE}40`,
                                                }}>
                                                    <EmojiEventsIcon sx={{ color: "#fff", fontSize: 26 }} />
                                                </Box>
                                                <Box>
                                                    <Typography sx={{ color: MUTED, fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase" }}>
                                                        En tête
                                                    </Typography>
                                                    <Typography sx={{ color: TEXT, fontWeight: 800, fontSize: 20, fontFamily: "'Sora', sans-serif" }}>
                                                        {resultsData.gagnant.prenom} {resultsData.gagnant.nom}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ ml: "auto", textAlign: "right" }}>
                                                    <Typography sx={{ color: BLUE, fontWeight: 800, fontSize: 28, fontFamily: "'Sora', sans-serif", lineHeight: 1 }}>
                                                        {resultsData.gagnant.vote_count}
                                                    </Typography>
                                                    <Typography sx={{ color: MUTED, fontSize: 12 }}>
                                                        {resultsData.gagnant.percentage?.toFixed(1)}% des votes
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        )}

                                        <Grid container spacing={3}>
                                            {/* Pie Chart */}
                                            <Grid item xs={12} md={5}>
                                                <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", p: 3 }}>
                                                    <Typography sx={{ color: MUTED, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, mb: 2 }}>
                                                        Répartition des votes
                                                    </Typography>
                                                    <ResponsiveContainer width="100%" height={260}>
                                                        <PieChart>
                                                            <Pie
                                                                data={resultsData.candidats}
                                                                dataKey="vote_count"
                                                                nameKey="nom"
                                                                cx="50%" cy="50%"
                                                                innerRadius={55} outerRadius={95}
                                                                paddingAngle={3}
                                                            >
                                                                {resultsData.candidats.map((_, i) => (
                                                                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="transparent" />
                                                                ))}
                                                            </Pie>
                                                            <Legend formatter={(v) => <span style={{ color: MUTED, fontSize: 12 }}>{v}</span>} />
                                                            <RechartsTooltip content={<CustomTooltip />} />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </Box>
                                            </Grid>

                                            {/* Bar Chart */}
                                            <Grid item xs={12} md={7}>
                                                <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", p: 3 }}>
                                                    <Typography sx={{ color: MUTED, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, mb: 2 }}>
                                                        Votes par candidat
                                                    </Typography>
                                                    <ResponsiveContainer width="100%" height={260}>
                                                        <BarChart data={resultsData.candidats} barSize={28}>
                                                            <CartesianGrid strokeDasharray="3 3" stroke={BORDER} vertical={false} />
                                                            <XAxis dataKey="nom" tick={{ fill: MUTED, fontSize: 13 }} axisLine={false} tickLine={false} />
                                                            <YAxis tick={{ fill: MUTED, fontSize: 13 }} axisLine={false} tickLine={false} />
                                                            <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: `${BLUE}08` }} />
                                                            <Bar dataKey="vote_count" name="Votes" radius={[6, 6, 0, 0]}>
                                                                {resultsData.candidats.map((_, i) => (
                                                                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                                                                ))}
                                                            </Bar>
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </Box>
                                            </Grid>

                                            {/* Ranking list */}
                                            <Grid item xs={12}>
                                                <Box sx={{ bgcolor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: "20px", p: 3 }}>
                                                    <Typography sx={{ color: MUTED, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, mb: 2 }}>
                                                        Classement complet
                                                    </Typography>
                                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                                                        {resultsData.candidats.map((c, i) => {
                                                            const maxV = Math.max(...resultsData.candidats.map(r => r.vote_count));
                                                            const pct = maxV > 0 ? (c.vote_count / maxV) * 100 : 0;
                                                            const color = PIE_COLORS[i % PIE_COLORS.length];
                                                            return (
                                                                <Box key={c.candidat_id} sx={{
                                                                    position: "relative", overflow: "hidden",
                                                                    borderRadius: "14px", p: 2,
                                                                    border: `1px solid ${i === 0 ? color + "30" : BORDER}`,
                                                                    bgcolor: i === 0 ? color + "06" : "#fafbff",
                                                                }}>
                                                                    <Box sx={{ position: "absolute", top: 0, left: 0, height: "100%", width: `${pct}%`, bgcolor: color, opacity: 0.05 }} />
                                                                    <Box sx={{ position: "relative", display: "flex", alignItems: "center", gap: 2 }}>
                                                                        <Box sx={{
                                                                            width: 30, height: 30, borderRadius: "9px",
                                                                            bgcolor: color + "18", border: `1px solid ${color}30`,
                                                                            display: "flex", alignItems: "center", justifyContent: "center",
                                                                            color, fontWeight: 800, fontSize: 13, flexShrink: 0,
                                                                        }}>
                                                                            {c.rang || i + 1}
                                                                        </Box>
                                                                        <Typography sx={{ color: TEXT, fontWeight: 600, fontSize: 14, flex: 1 }}>
                                                                            {c.prenom} {c.nom}
                                                                        </Typography>
                                                                        <Box sx={{ textAlign: "right" }}>
                                                                            <Typography sx={{ color: TEXT, fontWeight: 800, fontSize: 16, fontFamily: "'Sora', sans-serif", lineHeight: 1 }}>
                                                                                {c.vote_count}
                                                                            </Typography>
                                                                            <Typography sx={{ color: MUTED, fontSize: 11 }}>
                                                                                {c.percentage?.toFixed(1)}%
                                                                            </Typography>
                                                                        </Box>
                                                                    </Box>
                                                                </Box>
                                                            );
                                                        })}
                                                    </Box>
                                                </Box>
                                            </Grid>
                                        </Grid>

                                        {/* Anonymity proof banner */}
                                        {resultsData.anonymity_proof && (
                                            <Box sx={{ mt: 3, p: 2, bgcolor: "#f0f9ff", borderRadius: "12px", border: `1px solid ${TEAL}30` }}>
                                                <Typography sx={{ color: TEAL, fontSize: 11, fontWeight: 600, mb: 0.5 }}>
                                                    🔒 Preuve d'anonymat
                                                </Typography>
                                                <Typography sx={{ color: MUTED, fontSize: 11 }}>
                                                    {resultsData.anonymity_proof.anonymity_guarantee} ·
                                                    Méthode: {resultsData.anonymity_proof.verification_method} ·
                                                    {resultsData.anonymity_proof.user_ids_never_exposed && " Aucun ID utilisateur exposé"}
                                                </Typography>
                                            </Box>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </Box>
                </Box>

                {/* Context menu */}
                <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={closeMenu}
                    PaperProps={{
                        sx: {
                            bgcolor: SURFACE, border: `1px solid ${BORDER}`,
                            borderRadius: "14px", boxShadow: "0 16px 48px rgba(0,0,0,0.12)",
                            minWidth: 160, mt: 1,
                            "& .MuiMenuItem-root": {
                                fontSize: 13, fontWeight: 600, color: MUTED,
                                borderRadius: "9px", mx: 0.5, my: 0.25,
                                "&:hover": { bgcolor: BG, color: TEXT },
                            },
                        },
                    }}
                >
                    <MenuItem onClick={handleViewResults}>Voir les résultats</MenuItem>
                    <MenuItem onClick={closeMenu}>Modifier</MenuItem>
                    <Divider sx={{ borderColor: BORDER, my: 0.5 }} />
                    <MenuItem onClick={closeMenu} sx={{ color: `${RED} !important`, "&:hover": { bgcolor: "#fff5f5 !important" } }}>
                        Supprimer
                    </MenuItem>
                </Menu>
            </Box>
        </>
    );
}