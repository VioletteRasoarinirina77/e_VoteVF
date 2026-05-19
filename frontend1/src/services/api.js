
import axios from "axios";

import { useNavigate } from "react-router-dom";

// URL de ton backend FastAPI
const API_URL = "http://127.0.0.1:8000";
// Crée une instance Axios 
const api = axios.create({ baseURL: API_URL, });

// Intercepteur pour ajouter automatiquement le token JWT à chaque requête
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token"); // récupère le JWT depuis localStorage
        if (token) {
            config.headers["Authorization"] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Intercepteur de réponse pour gérer les erreurs 401
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login"; // redirection automatique
        }
        return Promise.reject(error);
    }
);

// ------------------------ Authentification ------------------------
export const loginUser = async (username, password) => {
    const params = new URLSearchParams();
    params.append("username", username);
    params.append("password", password);

    const response = await api.post("/users/token", params, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (response.data.access_token) {
        localStorage.setItem("token", response.data.access_token);
        localStorage.setItem("role", response.data.role); // stocke le rôle pour navigation
    }
    return response.data;
};

export const logoutUser = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.location.href = "/login";
};

// ------------------------ Utilisateurs ------------------------
export const registerUser = async (userData) => {
    const response = await api.post("/users/register", userData);
    return response.data;
};

export const getCurrentUser = async () => {
    const response = await api.get("/users/me");
    return response.data;
};

// Récupérer tous les utilisateurs (admin uniquement)
export const getAllUsers = async () => {
    const response = await api.get("/users/all");
    return response.data;
};

// ------------------------ Élections ------------------------
export const getElections = async () => {
    const response = await api.get("/elections");
    return response.data;
};

export const getActiveElections = async () => {
    const response = await api.get("/elections/active");
    return response.data;
};

// ------------------------ Candidats ------------------------
export const getCandidatsByElection = async (election_id) => {
    const response = await api.get(`/candidats/elections/${election_id}/candidats/`);
    return response.data;
};

export const getAllCandidats = async () => {
    const response = await api.get("/candidats/all");
    return response.data;
};

// ------------------------ Votes ------------------------
export const sendVote = async (voteData) => {
    const response = await api.post("/votes/", voteData);
    return response.data;
};

export const getVotes = async () => {
    const response = await api.get("/votes");
    return response.data;
};


// ------------------------ Résultats ------------------------
export const getResults = async (election_id) => {
    const response = await api.get(`/votes/results/${election_id}`);
    return response.data;
};

// ------------------------ Vérification faciale ------------------------
export const verifyFace = async (imageData, token) => {
    return await api.post(
        "/verify/verify-face/",
        { image: imageData },
        { headers: { Authorization: `Bearer ${token}` } }
    );
};


// ------------------------ Statistiques ------------------------

// Nombre total d'électeurs
export const getUsersCount = async () => {
    const response = await api.get("/users/count");
    return response.data;
};

// Nombre total de votes
export const getVotesCount = async () => {
    const response = await api.get("/votes/count");
    return response.data;
};










export default api;
