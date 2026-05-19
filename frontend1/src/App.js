import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import RegisterAdmin from "./components/RegisterAdmin";
import Vote from "./components/Vote";
import Results from "./components/Results";
import AdminDashboard from "./components/AdminDashboard";
import SiderBar from "./components/Sidebar";

import CandidatsList from "./components/CandidatsList";
import ElecteursList from "./components/ElecteursList";
import ElectionList from "./components/ElectionsManager";
import AddCandidat from "./components/AddCandidat";



// PrivateRoute pour vérifier si l'utilisateur est connecté
const PrivateRoute = ({ children, role }) => {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");

  if (!token) return <Navigate to="/login" />; // pas connecté
  if (role && role !== userRole) return <Navigate to="/" />; // rôle non autorisé

  return children;
};

// Wrapper pour gérer navigation après login
const AppRoutes = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("token"));
  const navigate = useNavigate();

  const handleLogin = () => {
    setIsLoggedIn(true);
    const role = localStorage.getItem("role");
    if (role === "admin") navigate("/admin-dashboard");
    else if (role === "electeur") navigate("/vote");
    else navigate("/");
  };

  return (
    <Routes>
      <Route path="/login" element={<Login onLogin={handleLogin} />} />
      <Route path="/register" element={<Register />} />
      <Route path="/registerAdmin" element={<RegisterAdmin />} />

      <Route
        path="/vote"
        element={
          <PrivateRoute role="electeur">
            <Vote />
          </PrivateRoute>
        }
      />

      <Route
        path="/results"
        element={
          <PrivateRoute>
            <Results />
          </PrivateRoute>
        }
      />
      <Route
        path="/SiderBar"
        element={
          <PrivateRoute>
            <SiderBar />
          </PrivateRoute>
        }
      />

      <Route
        path="/admin-dashboard"
        element={
          <PrivateRoute role="admin">
            <AdminDashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/AddCandidat"
        element={
          <PrivateRoute role="admin">
            <AddCandidat />
          </PrivateRoute>
        }
      />


      <Route
        path="/admin/candidats"
        element={
          <PrivateRoute role="admin">
            <CandidatsList />
          </PrivateRoute>
        }
      />



      <Route
        path="/admin/electeurs"
        element={
          <PrivateRoute role="admin">
            <ElecteursList /> {/* ton composant liste électeurs */}
          </PrivateRoute>
        }
      />

      <Route
        path="/admin/elections"
        element={
          <PrivateRoute role="admin">
            <ElectionList /> {/* ton composant liste election */}
          </PrivateRoute>
        }
      />





      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
