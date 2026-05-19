// src/components/Sidebar.js
import React from "react";
import {
    Box,
    Typography,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Divider,
    Button,
    Avatar,
    Chip,
    useTheme,
    alpha
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import HowToVoteIcon from "@mui/icons-material/HowToVote";
import BarChartIcon from "@mui/icons-material/BarChart";
import LogoutIcon from "@mui/icons-material/Logout";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { useNavigate, useLocation } from "react-router-dom";

export default function Sidebar() {
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();

    const handleLogout = () => {
        localStorage.clear();
        navigate("/login");
    };

    const menuItems = [
        {
            text: "Dashboard",
            icon: <DashboardIcon />,
            path: "/admin-dashboard",
            color: "#4FC3F7"
        },
        {
            text: "Élections",
            icon: <PeopleIcon />,
            path: "/admin/elections",
            color: "#81C784"
        },
        {
            text: "Électeurs",
            icon: <PeopleIcon />,
            path: "/admin/electeurs",
            color: "#81C784"
        },
        {
            text: "Candidats",
            icon: <HowToVoteIcon />,
            path: "/admin/candidats",
            color: "#FFB74D"
        },

        {
            text: "Résultats",
            icon: <BarChartIcon />,
            path: "/results",
            color: "#F06292"
        }
    ];

    const isActiveRoute = (path) => location.pathname === path;

    return (
        <Box
            sx={{
                width: 280,
                height: "100vh",
                background: `linear-gradient(135deg, 
                    ${theme.palette.primary.dark} 0%, 
                    ${theme.palette.primary.main} 50%, 
                    ${theme.palette.primary.light} 100%)`,
                color: "white",
                display: "flex",
                flexDirection: "column",
                position: "relative",
                boxShadow: "4px 0 20px rgba(0,0,0,0.1)",
            }}
        >
            {/* Header avec avatar et titre */}
            <Box sx={{
                p: 3,
                textAlign: "center",
                position: "relative",
                zIndex: 1
            }}>
                <Avatar
                    sx={{
                        width: 64,
                        height: 64,
                        mx: "auto",
                        mb: 2,
                        bgcolor: alpha("#ffffff", 0.2),
                        border: `3px solid ${alpha("#ffffff", 0.3)}`,
                        transition: "all 0.3s ease",
                    }}
                >
                    <AdminPanelSettingsIcon sx={{ fontSize: 32 }} />
                </Avatar>

                <Typography
                    variant="h5"
                    sx={{
                        fontWeight: 700,
                        mb: 1,
                        textShadow: "0 2px 4px rgba(0,0,0,0.3)"
                    }}
                >
                    Admin Panel
                </Typography>

                <Chip
                    label="Système de Vote"
                    size="small"
                    sx={{
                        bgcolor: alpha("#ffffff", 0.2),
                        color: "white",
                        fontSize: "0.75rem",
                        fontWeight: 500,
                        border: `1px solid ${alpha("#ffffff", 0.3)}`
                    }}
                />
            </Box>

            {/* Navigation */}
            <List
                component="nav"
                sx={{
                    flex: 1,
                    px: 2,
                    position: "relative",
                    zIndex: 1
                }}
            >
                {menuItems.map((item) => (
                    <ListItemButton
                        key={item.text}
                        onClick={() => navigate(item.path)}
                        sx={{
                            borderRadius: 3,
                            mb: 1,
                            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                            position: "relative",
                            overflow: "hidden",
                            bgcolor: isActiveRoute(item.path)
                                ? alpha("#ffffff", 0.15)
                                : "transparent",
                            "&:hover": {
                                bgcolor: alpha("#ffffff", 0.1),
                            },
                            "&::before": {
                                content: '""',
                                position: "absolute",
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: 4,
                                bgcolor: item.color,
                                transform: isActiveRoute(item.path) ? "scaleX(1)" : "scaleX(0)",
                                transformOrigin: "left",
                                transition: "transform 0.3s ease"
                            }
                        }}
                    >
                        <ListItemIcon
                            sx={{
                                minWidth: 48,
                                color: isActiveRoute(item.path) ? item.color : "white",
                                transition: "all 0.3s ease",
                                "& .MuiSvgIcon-root": {
                                    fontSize: 24
                                }
                            }}
                        >
                            {item.icon}
                        </ListItemIcon>

                        <ListItemText
                            primary={item.text}
                            sx={{
                                "& .MuiTypography-root": {
                                    fontWeight: isActiveRoute(item.path) ? 600 : 400,
                                    fontSize: "1rem"
                                }
                            }}
                        />

                        {/* Badge pour route active */}
                        {isActiveRoute(item.path) && (
                            <Box
                                sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: "50%",
                                    bgcolor: item.color,
                                    boxShadow: `0 0 8px ${item.color}`,
                                    animation: "pulse 2s infinite"
                                }}
                            />
                        )}
                    </ListItemButton>
                ))}
            </List>

            {/* Divider stylisé */}
            <Divider
                sx={{
                    mx: 3,
                    borderColor: alpha("#ffffff", 0.2),
                    position: "relative",

                }}
            />

            {/* Bouton de déconnexion */}
            <Box sx={{ p: 3, position: "relative", zIndex: 1 }}>
                <Button
                    fullWidth
                    startIcon={<LogoutIcon />}
                    onClick={handleLogout}
                    sx={{
                        color: "white",
                        py: 1.5,
                        borderRadius: 3,
                        bgcolor: alpha("#ffffff", 0.1),
                        border: `1px solid ${alpha("#ffffff", 0.2)}`,
                        fontWeight: 600,
                        fontSize: "0.95rem",
                    }}
                >
                    Déconnexion
                </Button>
            </Box>

            {/* Animations CSS */}
            <style jsx>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.5; }
                }
            `}</style>
        </Box>
    );
}