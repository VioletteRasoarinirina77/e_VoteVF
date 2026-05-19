import React, { useState, useEffect, useRef } from 'react';
import {
    Box, Typography, Button, TextField, Dialog, DialogTitle,
    DialogContent, DialogActions, Chip, Alert, CircularProgress,
    InputAdornment, ToggleButton, ToggleButtonGroup
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import SortIcon from '@mui/icons-material/Sort';
import Sidebar from "./Sidebar";
import './styles/ElectionsManager.css';

const ITEMS_PER_PAGE = 6;

const ElectionsManager = () => {
    const [elections, setElections] = useState([]);
    const [filteredElections, setFilteredElections] = useState([]);
    const [displayedElections, setDisplayedElections] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortAsc, setSortAsc] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [page, setPage] = useState(1);

    const [open, setOpen] = useState(false);
    const [formData, setFormData] = useState({ titre: '', date: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const scrollRef = useRef(null);

    const getAuthToken = () =>
        localStorage.getItem('authToken') ||
        localStorage.getItem('token') ||
        localStorage.getItem('access_token');

    const handleAuthError = () => {
        localStorage.clear();
        window.location.href = '/login';
    };

    // --- Récupération des élections avec nombre de candidats ---
    const fetchElections = async () => {
        try {
            setLoading(true);
            const token = getAuthToken();
            if (!token) return handleAuthError();

            const response = await fetch('http://localhost:8000/elections/all', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.status === 401) return handleAuthError();
            if (!response.ok) throw new Error('Erreur lors de la récupération des élections');

            const data = await response.json();
            setElections(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Déterminer le statut d'une élection ---
    const getElectionStatus = (date_debut, date_fin) => {
        const now = new Date();
        const start = new Date(date_debut);
        const end = new Date(date_fin);
        end.setHours(23, 59, 59, 999); // inclure toute la journée de fin

        if (now < start) return { status: 'À venir', color: 'warning' };
        if (now > end) return { status: 'Terminée', color: 'default' };
        return { status: 'En cours', color: 'success' };
    };

    // --- Appliquer recherche, filtre, tri et pagination ---
    const applySearchFilterSort = () => {
        let list = [...elections];

        // Recherche
        if (searchQuery) {
            list = list.filter(e =>
                e.titre.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Filtrage par statut
        if (filterStatus !== 'all') {
            list = list.filter(e => getElectionStatus(e.date_debut, e.date_fin).status === filterStatus);
        }

        // Tri par date_debut
        list.sort((a, b) =>
            sortAsc
                ? new Date(a.date_debut) - new Date(b.date_debut)
                : new Date(b.date_debut) - new Date(a.date_debut)
        );

        setFilteredElections(list);
        setDisplayedElections(list.slice(0, ITEMS_PER_PAGE));
        setPage(1);
    };

    useEffect(() => { fetchElections(); }, []);
    useEffect(() => { applySearchFilterSort(); }, [elections, searchQuery, sortAsc, filterStatus]);

    const loadMore = () => {
        const nextPage = page + 1;
        const startIndex = page * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const more = filteredElections.slice(startIndex, endIndex);
        setDisplayedElections(prev => [...prev, ...more]);
        setPage(nextPage);
    };

    // --- Scroll observer pour pagination infinie ---
    useEffect(() => {
        const scrollContainer = scrollRef.current;
        if (!scrollContainer) return;

        const handleScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
            if (scrollTop + clientHeight >= scrollHeight - 10) loadMore();
        };

        scrollContainer.addEventListener('scroll', handleScroll);
        return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }, [filteredElections, page]);

    // --- Gestion formulaire ---
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const addElection = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const token = getAuthToken();
            if (!token) return handleAuthError();

            // ⚠️ ENVOYER SEULEMENT LA DATE
            const newElection = {
                titre: formData.titre,
                date_debut: formData.date, // YYYY-MM-DD
                date_fin: formData.date    // YYYY-MM-DD
            };

            const response = await fetch('http://localhost:8000/elections/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newElection)
            });

            if (response.status === 401) return handleAuthError();

            if (!response.ok) {
                const errorData = await response.json();
                const message = Array.isArray(errorData.detail)
                    ? errorData.detail.map(e => e.msg).join(', ')
                    : errorData.detail || 'Erreur lors de l’ajout';
                throw new Error(message);
            }

            const createdElection = await response.json();
            setElections(prev => [...prev, createdElection]);
            setFormData({ titre: '', date: '' });
            setOpen(false);
            setSuccess('Élection ajoutée avec succès');
            setError('');
            setTimeout(() => setSuccess(''), 3000);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };



    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    };

    const getMinDate = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    };

    const handleFilterChange = (_, newStatus) => {
        if (newStatus) setFilterStatus(newStatus);
    };

    return (
        <Box sx={{ display: 'flex' }}>
            <Sidebar />
            <Box className="page-container" component="main">
                <Box className="election-box">
                    <div className="title-header">
                        <h1>Gestion des Élections</h1>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setOpen(true)}
                            sx={{ bgcolor: '#007bff', '&:hover': { bgcolor: '#0069d9' } }}
                        >+ Nouvelle Élection</Button>
                    </div>

                    <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                        <TextField
                            variant="outlined"
                            placeholder="Rechercher une élection"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            fullWidth
                            InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) }}
                        />
                        <Button onClick={() => setSortAsc(!sortAsc)} startIcon={<SortIcon />}>
                            Trier {sortAsc ? "↑" : "↓"}
                        </Button>
                    </Box>

                    <ToggleButtonGroup value={filterStatus} exclusive onChange={handleFilterChange} sx={{ mb: 3 }}>
                        <ToggleButton value="all">Toutes</ToggleButton>
                        <ToggleButton value="En cours">En cours</ToggleButton>
                        <ToggleButton value="Terminée">Terminées</ToggleButton>
                        <ToggleButton value="À venir">À venir</ToggleButton>
                    </ToggleButtonGroup>

                    {error && <Alert severity="error">{error}</Alert>}
                    {success && <Alert severity="success">{success}</Alert>}

                    <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
                        <DialogTitle>Ajouter une nouvelle élection</DialogTitle>
                        <form>
                            <DialogContent>
                                <TextField
                                    autoFocus
                                    name="titre"
                                    label="Titre"
                                    fullWidth
                                    value={formData.titre}
                                    onChange={handleInputChange}
                                    required
                                    sx={{ mb: 2 }}
                                />
                                <TextField
                                    name="date"
                                    label="Date"
                                    type="date"
                                    fullWidth
                                    value={formData.date}
                                    onChange={handleInputChange}
                                    required
                                    InputLabelProps={{ shrink: true }}
                                    inputProps={{ min: getMinDate() }}
                                />
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setOpen(false)}>Annuler</Button>
                                <Button onClick={addElection}>Ajouter</Button>
                            </DialogActions>
                        </form>
                    </Dialog>

                    <div className="scroll-container" ref={scrollRef}>
                        {loading && displayedElections.length === 0 ? (
                            <Box sx={{ textAlign: 'center', mt: 3 }}><CircularProgress /></Box>
                        ) : displayedElections.length === 0 ? (
                            <Typography sx={{ textAlign: 'center', mt: 3 }}>Aucune élection trouvée.</Typography>
                        ) : (
                            displayedElections.map(election => {
                                const status = getElectionStatus(election.date_debut, election.date_fin);
                                return (
                                    <div className="election-card" key={election.election_id}>
                                        <div className="election-card-header">
                                            <div className="election-title">{election.titre}</div>
                                            <Chip label={status.status} color={status.color} size="small" />
                                        </div>
                                        <div className="election-meta">
                                            <span>📅 Du {formatDate(election.date_debut)} </span>
                                            <span>👤 {election.candidats_count || 0} candidats</span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </Box>
            </Box>
        </Box>
    );
};

export default ElectionsManager;
