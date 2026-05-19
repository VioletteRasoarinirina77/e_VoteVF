import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";

// ─── Global styles injected once ───────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300&family=DM+Sans:wght@300;400;500&display=swap');

  :root {
    --ink: rgba(25, 118, 210, 0.8);   /* fond extérieur bleu */
    --surface: #ffffff;                /* intérieur blanc */
    --panel: #f8faff;                 /* panneaux légèrement bleutés */
    --border: #e2e8f0;                /* bordures gris clair */
    --gold: #1976d2;                  /* bleu principal pour accents */
    --gold-light:  #1976d2; 
    --gold-dim: rgba(25, 118, 210, 0.08);
    --text: #0d0d0e;                  /* texte foncé pour lisibilité */
    --muted: #1f1f20;
    --success: hsl(160, 89%, 29%);
    --error: #ef4444;
    --info: #3b82f6;
    --radius: 16px;
    --glow: 0 0 40px rgba(25, 118, 210, 0.12);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  .vote-root {
    min-height: 100vh;
    background: var(--ink);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 40px 20px 60px;
    font-family: 'DM Sans', sans-serif;
    position: relative;
    overflow-x: hidden;
  }

  /* Ambient background blobs (optionnel, bleuté) */
  .vote-root::before {
    content: '';
    position: fixed;
    inset: 0;
    background:
      radial-gradient(ellipse 60% 50% at 20% 10%, rgba(25,118,210,0.1) 0%, transparent 60%),
      radial-gradient(ellipse 50% 60% at 80% 80%, rgba(25,118,210,0.08) 0%, transparent 60%);
    pointer-events: none;
    z-index: 0;
  }

  .vote-card {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 620px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 24px;
    box-shadow: 0 32px 80px rgba(0,0,0,0.1), var(--glow);
    overflow: hidden;
  }

  /* Subtle top gold line (bleue) */
  .vote-card::before {
    content: '';
    position: absolute;
    top: 0; left: 10%; right: 10%;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--gold), transparent);
  }

  /* ── Header ── */
  .vote-header {
    padding: 44px 44px 32px;
    text-align: center;
    position: relative;
  }

  .vote-shield {
    width: 56px; height: 56px;
    margin: 0 auto 20px;
    background: var(--gold-dim);
    border: 1px solid rgba(25,118,210,0.3);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 22px;
    color: var(--gold);
  }

  .vote-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: clamp(26px, 5vw, 34px);
    font-weight: 300;
    letter-spacing: 0.02em;
    color: var(--text);
    line-height: 1.2;
    margin-bottom: 10px;
  }

  .vote-title em {
    font-style: italic;
    color: var(--gold);
  }

  .vote-subtitle {
    font-size: 14px;
    font-weight: 300;
    color: var(--muted);
    letter-spacing: 0.03em;
    line-height: 1.6;
  }

  /* ── Body ── */
  .vote-body {
    padding: 0 36px 44px;
  }

  /* ── Status pill ── */
  .status-pill {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 18px;
    border-radius: 12px;
    border: 1px solid;
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0.02em;
    margin-bottom: 20px;
    transition: all 0.4s ease;
  }

  .status-pill.verified {
    background: rgba(16,185,129,0.08);
    border-color: rgba(16,185,129,0.25);
    color: var(--success);
  }

  .status-pill.pending {
    background: rgba(25,118,210,0.07);
    border-color: rgba(25,118,210,0.2);
    color: var(--gold);
  }

  .status-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
    animation: pulse 2s infinite;
  }

  .status-dot.verified { background: var(--success); }
  .status-dot.pending  { background: var(--gold); }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: 0.5; transform: scale(0.8); }
  }

  /* ── Alert ── */
  .alert {
    display: flex; align-items: flex-start; gap: 12px;
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid;
    font-size: 13px;
    line-height: 1.55;
    margin-bottom: 16px;
  }

  .alert.error   { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.2); color: var(--error); }
  .alert.info    { background: rgba(59,130,246,0.08); border-color: rgba(59,130,246,0.2); color: var(--info); }
  .alert.success { background: rgba(16,185,129,0.08); border-color: rgba(16,185,129,0.2); color: var(--success); }

  .alert-icon { font-size: 15px; flex-shrink: 0; margin-top: 1px; }

  /* ── Webcam panel ── */
  .webcam-panel {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 24px;
    margin-bottom: 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }

  .webcam-label {
    font-family: 'Cormorant Garamond', serif;
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: -4px;
  }

  .webcam-frame {
    position: relative;
    width: 100%;
    max-width: 280px;
  }

  .webcam-frame video {
    width: 100%;
    border-radius: 12px;
    display: block;
    background: #f1f5f9;
    border: 1px solid var(--border);
  }

  /* Corner brackets (bleus) */
  .webcam-frame::before,
  .webcam-frame::after {
    content: '';
    position: absolute;
    width: 20px; height: 20px;
    border-color: var(--gold);
    border-style: solid;
    z-index: 2;
  }
  .webcam-frame::before { top: -1px; left: -1px; border-width: 2px 0 0 2px; border-radius: 4px 0 0 0; }
  .webcam-frame::after  { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; border-radius: 0 0 4px 0; }

  .webcam-frame-tl,
  .webcam-frame-br {
    position: absolute;
    width: 20px; height: 20px;
    border-color: var(--gold);
    border-style: solid;
    z-index: 2;
  }
  .webcam-frame-tl { top: -1px; right: -1px; border-width: 2px 2px 0 0; border-radius: 0 4px 0 0; }
  .webcam-frame-br { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; border-radius: 0 0 0 4px; }

  /* ── Buttons ── */
 /* ── Buttons ── */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 10px;
  font-family: 'DM Sans', sans-serif;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: all 0.2s ease;
  background: rgb(41, 134, 226);  /* fond bleu par défaut */
  border: none;
  color: white;
  outline: none;
  position: relative;
  overflow: hidden;
}

.btn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0);
  transition: background 0.2s;
}

.btn:hover::after {
  background: rgba(0, 0, 0, 0.08);  /* assombrissement léger (plus propre que du rouge) */
}

.btn:active {
  transform: scale(0.98);
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
}

.btn:disabled::after {
  display: none;
}

/* Variante gold (bouton principal de vote) */
.btn-gold {
  background: linear-gradient(135deg, #1976d2, #42a5f5);
  color: white;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(25, 118, 210, 0.3);
}

.btn-gold:hover:not(:disabled) {
  background: linear-gradient(135deg, #1565c0, #1e88e5);
  box-shadow: 0 6px 18px rgba(25, 118, 210, 0.4);
}

/* Variante ghost (bouton secondaire, ex: vérification) */
.btn-ghost {
  background: #ffffff;        /* fond blanc */
  border: 1px solid #cbd5e1;
  color: #1e293b;
}

.btn-ghost:hover:not(:disabled) {
  background: hsla(212, 29%, 90%, 0.60);
  border-color: #1976d2;
}

.btn-ghost::after {
  display: none;  /* pas d'overlay supplémentaire pour le ghost */
}
  .btn-full { width: 100%; padding: 16px; font-size: 14px; border-radius: 12px; }

  /* ── Election card ── */
  .election-block {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 28px;
    margin-bottom: 20px;
  }

  .election-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 22px;
    font-weight: 400;
    color: var(--text);
    margin-bottom: 6px;
  }

  .election-active-badge {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--success);
    margin-bottom: 16px;
  }

  .election-active-badge span {
    width: 6px; height: 6px;
    background: var(--success);
    border-radius: 50%;
    animation: pulse 2s infinite;
  }

  .countdown-chip {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 16px;
    background: rgba(25,118,210,0.07);
    border: 1px solid rgba(25,118,210,0.15);
    border-radius: 10px;
    margin-bottom: 16px;
  }

  .countdown-icon { font-size: 16px; }

  .countdown-text {
    font-size: 13px;
    font-weight: 500;
    color: var(--gold);
    letter-spacing: 0.02em;
  }

  .election-dates {
    font-size: 12px;
    color: var(--muted);
    margin-bottom: 20px;
    letter-spacing: 0.02em;
  }

  /* ── Candidate radio items ── */
  .candidate-list { display: flex; flex-direction: column; gap: 10px; }

  .candidate-item {
    display: flex; align-items: center; gap: 14px;
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid var(--border);
    cursor: pointer;
    transition: all 0.2s ease;
    position: relative;
    background: transparent;
    width: 100%;
    text-align: left;
  }

  .candidate-item:hover {
    background: rgba(25,118,210,0.04);
    border-color: rgba(25,118,210,0.3);
  }

  .candidate-item.selected {
    background: var(--gold-dim);
    border-color: rgba(25,118,210,0.5);
  }

  .candidate-radio {
    width: 18px; height: 18px;
    border-radius: 50%;
    border: 2px solid var(--border);
    flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s ease;
  }

  .candidate-item.selected .candidate-radio {
    border-color: var(--gold);
    background: var(--gold);
  }

  .candidate-radio-dot {
    width: 6px; height: 6px;
    background: white;
    border-radius: 50%;
  }

  .candidate-avatar {
    width: 42px; height: 42px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--border);
    flex-shrink: 0;
    background: #e2e8f0;
    display: flex; align-items: center; justify-content: center;
    font-size: 16px;
    color: var(--muted);
    overflow: hidden;
    transition: border-color 0.2s;
  }

  .candidate-item.selected .candidate-avatar { border-color: var(--gold); }

  .candidate-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--text);
    letter-spacing: 0.01em;
  }

  /* ── Divider ── */
  .divider {
    height: 1px;
    background: var(--border);
    margin: 28px 0;
  }

  /* ── Success dialog overlay ── */
  .dialog-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.5);
    backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
    z-index: 100;
    padding: 20px;
    animation: fadeIn 0.3s ease;
  }

  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes slideUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }

  .dialog-box {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 44px 36px;
    text-align: center;
    max-width: 380px;
    width: 100%;
    box-shadow: 0 40px 100px rgba(0,0,0,0.2), var(--glow);
    animation: slideUp 0.35s ease;
    position: relative;
  }

  .dialog-box::before {
    content: '';
    position: absolute;
    top: 0; left: 15%; right: 15%;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--gold), transparent);
  }

  .dialog-icon {
    font-size: 48px;
    margin-bottom: 20px;
    display: block;
  }

  .dialog-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 26px;
    font-weight: 400;
    color: var(--text);
    margin-bottom: 12px;
  }

  .dialog-body {
    font-size: 13px;
    font-weight: 300;
    color: var(--muted);
    line-height: 1.65;
    margin-bottom: 28px;
  }

  /* ── Loading spinner ── */
  .spinner {
    width: 20px; height: 20px;
    border: 2px solid rgba(25,118,210,0.3);
    border-top-color: var(--gold);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .loading-center {
    display: flex; flex-direction: column; align-items: center; gap: 16px;
    padding: 48px 0;
  }

  .loading-text {
    font-size: 13px;
    font-weight: 300;
    color: var(--muted);
    letter-spacing: 0.05em;
  }

  /* ── Empty state ── */
  .empty-state {
    text-align: center;
    padding: 48px 0;
  }

  .empty-icon { font-size: 40px; margin-bottom: 16px; opacity: 0.4; }

  .empty-text {
    font-family: 'Cormorant Garamond', serif;
    font-size: 18px;
    font-weight: 300;
    color: var(--muted);
    font-style: italic;
  }

  /* ── Debug chip ── */
  .debug-chip {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 12px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 20px;
    font-size: 11px;
    color: var(--info);
    font-family: monospace;
    letter-spacing: 0.03em;
    margin-bottom: 16px;
  }
`;

// ─── Utilities ─────────────────────────────────────────────────────────────────
const API_URL = "http://127.0.0.1:8000";
const getToken = () => localStorage.getItem("token");
const extractFilename = (p) => (p && typeof p === "string" && p !== "string" ? p.split(/[/\\]/).pop() : null);
const getCandidateImageUrl = (c) => { const f = extractFilename(c.image_path); return f ? `${API_URL}/candidats/images/${f}` : null; };

const formatErrorMessage = (err) => {
    if (!err) return "";
    if (typeof err === "string") return err;
    const data = err.response?.data;
    if (data) {
        if (typeof data === "object") {
            if (data.title && data.message) return `${data.title} — ${data.message}`;
            if (data.detail) return typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
            return data.message || data.error || JSON.stringify(data);
        }
        return String(data);
    }
    return err.message || JSON.stringify(err);
};

const extractReadableError = (d) => {
    if (!d) return "Erreur inconnue";
    if (typeof d === "object") {
        if (d.title && d.message) {
            let m = `${d.title} — ${d.message}`;
            if (d.action) m += `\n${d.action}`;
            return m;
        }
        if (d.detail && typeof d.detail === "object") return extractReadableError(d.detail);
        return d.message || d.error || JSON.stringify(d);
    }
    return String(d);
};

// ─── Custom hooks ───────────────────────────────────────────────────────────────
const useElections = () => {
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetch = async () => {
            const token = getToken();
            if (!token) { setError("Vous devez être connecté."); setLoading(false); return; }
            try {
                const res = await axios.get(`${API_URL}/elections/active`, { headers: { Authorization: `Bearer ${token}` } });
                const withCandidates = await Promise.all(res.data.map(async (el) => {
                    const cr = await axios.get(`${API_URL}/elections/${el.election_id}/candidats/`, { headers: { Authorization: `Bearer ${token}` } });
                    return { ...el, candidats: cr.data };
                }));
                setElections(withCandidates);
                setError(null);
            } catch (err) {
                const d = err.response?.data?.detail;
                setError(d ? extractReadableError(d) : formatErrorMessage(err));
                if (err.response?.status === 404) setElections([]);
            } finally { setLoading(false); }
        };
        fetch();
    }, []);

    return { elections, loading, error };
};



const useWebcam = (enabled) => {
    const videoRef = useRef(null);
    const [allowed, setAllowed] = useState(false);
    const [err, setErr] = useState(null);
    useEffect(() => {
        let stream = null;
        if (!enabled) return;
        (async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) videoRef.current.srcObject = stream;
                setAllowed(true); setErr(null);
            } catch { setErr("Accès webcam refusé. Veuillez autoriser la caméra."); setAllowed(false); }
        })();
        return () => {
            stream?.getTracks().forEach(t => t.stop());
            if (videoRef.current) videoRef.current.srcObject = null;
            setAllowed(false);
        };
    }, [enabled]);
    return { videoRef, webcamAllowed: allowed, webcamError: err };
};

const useFaceVerification = (videoRef) => {
    const [isVerified, setIsVerified] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [distance, setDistance] = useState(null);
    const [error, setError] = useState(null);
    const [detailedError, setDetailedError] = useState(null);

    const captureAndVerify = useCallback(async () => {
        setVerifying(true); setError(null); setDetailedError(null); setDistance(null);
        try {
            await new Promise(r => setTimeout(r, 300));
            if (!videoRef.current?.videoWidth) throw new Error("Webcam non prête. Réessayez.");
            const canvas = document.createElement("canvas");
            canvas.width = 640; canvas.height = 480;
            const ctx = canvas.getContext("2d");
            ctx.filter = "contrast(1.2) brightness(1.1)";
            ctx.drawImage(videoRef.current, 0, 0, 640, 480);
            const imageData = canvas.toDataURL("image/jpeg", 0.9);
            const token = getToken();
            const res = await axios.post(`${API_URL}/verify/verify-face/`, { image: imageData },
                { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, timeout: 30000 });
            if (res.data.verified === true) {
                setIsVerified(true); setDistance(res.data.distance ?? null);
            } else {
                setIsVerified(false); setDistance(res.data.distance ?? null);
                res.data.title ? setDetailedError(res.data) : setError(res.data.error || "Échec de vérification.");
            }
        } catch (err) {
            const data = err.response?.data;
            if (data && typeof data === "object" && data.title) setDetailedError(data);
            else setError(formatErrorMessage(err));
            setIsVerified(false);
        } finally { setVerifying(false); }
    }, [videoRef]);

    return { isVerified, verifying, distance, error, detailedError, captureAndVerify };
};

// ─── Sub-components ─────────────────────────────────────────────────────────────

const CandidateAvatar = ({ candidat }) => {
    const src = getCandidateImageUrl(candidat);
    const [imgOk, setImgOk] = useState(!!src);
    const initials = `${candidat.prenom?.[0] ?? ""}${candidat.nom?.[0] ?? ""}`.toUpperCase();
    return (
        <div className="candidate-avatar">
            {imgOk && src
                ? <img src={src} alt={initials} style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={() => setImgOk(false)} />
                : <span style={{ fontSize: 13, fontWeight: 600 }}>{initials || "?"}</span>}
        </div>
    );
};

const ElectionItem = ({ election, selectedElectionId, selectedChoice, onSelectCandidate }) => {
    const isThisElection = election.election_id === selectedElectionId;

    return (
        <div className="election-block">
            <div className="election-title">{election.titre}</div>
            <div className="election-active-badge"><span></span> Active</div>


            <div className="election-dates">
                Du {new Date(election.date_debut).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
            </div>

            <div className="candidate-list">
                {election.candidats.map((candidat) => {
                    const selected = isThisElection && selectedChoice === candidat.candidat_id;
                    return (
                        <button
                            key={candidat.candidat_id}
                            className={`candidate-item${selected ? " selected" : ""}`}
                            onClick={() => onSelectCandidate(election.election_id, candidat.candidat_id)}
                        >
                            <div className="candidate-radio">
                                {selected && <div className="candidate-radio-dot" />}
                            </div>
                            <CandidateAvatar candidat={candidat} />
                            <span className="candidate-name">{candidat.prenom} {candidat.nom}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

const DetailedErrorAlert = ({ error }) => {
    if (!error) return null;
    if (typeof error === "object" && error.title) {
        return (
            <div className="alert error">
                <span className="alert-icon">⚠</span>
                <div>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{error.title}</div>
                    <div style={{ fontWeight: 300 }}>{error.message}</div>
                    {error.action && <div style={{ marginTop: 4, fontStyle: "italic", opacity: 0.8 }}>{error.action}</div>}
                    {error.tips?.length > 0 && (
                        <ul style={{ marginTop: 8, paddingLeft: 16, opacity: 0.85 }}>
                            {error.tips.map((tip, i) => <li key={i} style={{ fontSize: 12, marginBottom: 2 }}>{tip}</li>)}
                        </ul>
                    )}
                </div>
            </div>
        );
    }
    return <div className="alert error"><span className="alert-icon">⚠</span><span>{String(error)}</span></div>;
};

const VerificationPanel = ({ videoRef, webcamAllowed, isVerified, verifying, onVerify, error, detailedError }) => (
    <div className="webcam-panel">
        <span className="webcam-label">Vérification biométrique</span>
        <div className="webcam-frame">
            <video ref={videoRef} autoPlay muted playsInline style={{ borderRadius: 12, display: "block", width: "100%", background: "#f1f5f9", border: "1px solid var(--border)" }} />
            <div className="webcam-frame-tl" />
            <div className="webcam-frame-br" />
        </div>

        <button
            className="btn btn-ghost"
            onClick={onVerify}
            disabled={verifying || !webcamAllowed}
            style={{ minWidth: 200 }}
        >
            {verifying ? <div className="spinner" /> : <><span>🔍</span> Vérifier mon identité</>}
        </button>

        {isVerified && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--success)", fontSize: 13 }}>
                <span>✓</span> Identité confirmée
            </div>
        )}
        {detailedError && <DetailedErrorAlert error={detailedError} />}
        {error && !detailedError && <div className="alert error"><span className="alert-icon">⚠</span><span>{error}</span></div>}
    </div>
);

// ─── Main component ─────────────────────────────────────────────────────────────
export default function Vote() {
    const { elections, loading: electionsLoading, error: electionsError } = useElections();
    const { videoRef, webcamAllowed, webcamError } = useWebcam(elections.length > 0);
    const { isVerified, verifying, distance, error: verificationError, detailedError: verificationDetailedError, captureAndVerify } = useFaceVerification(videoRef);

    const [selectedElectionId, setSelectedElectionId] = useState(null);
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [voteError, setVoteError] = useState(null);
    const [successDialogOpen, setSuccessDialogOpen] = useState(false);

    const handleSelectCandidate = (electionId, candidateId) => {
        setSelectedElectionId(electionId);
        setSelectedChoice(candidateId);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setVoteError(null);
        if (!selectedElectionId || !selectedChoice) { setVoteError("Veuillez sélectionner un candidat."); return; }
        if (!isVerified) { setVoteError("Veuillez vérifier votre identité avant de voter."); return; }
        try {
            const token = getToken();
            await axios.post(`${API_URL}/votes/`, { election_id: selectedElectionId, candidat_id: selectedChoice },
                { headers: { Authorization: `Bearer ${token}` } });
            setSuccessDialogOpen(true);
        } catch (err) { setVoteError(formatErrorMessage(err)); }
    };

    const handleDialogClose = () => {
        setSuccessDialogOpen(false);
        setSelectedElectionId(null);
        setSelectedChoice(null);
        // navigate("/login");   // ← uncomment when useNavigate is wired
    };

    const globalError = electionsError || webcamError || voteError;

    return (
        <>
            <style>{STYLES}</style>
            <div className="vote-root">
                <div className="vote-card">

                    {/* Header */}
                    <div className="vote-header">
                        <div className="vote-shield">🛡</div>
                        <h1 className="vote-title">
                            Élections <em>en cours</em>
                        </h1>
                        <p className="vote-subtitle">
                            Sélectionnez votre candidat et vérifiez votre identité pour soumettre votre vote en toute sécurité.
                        </p>
                    </div>

                    {/* Body */}
                    <div className="vote-body">

                        {/* Verification status */}
                        <div className={`status-pill ${isVerified ? "verified" : "pending"}`}>
                            <div className={`status-dot ${isVerified ? "verified" : "pending"}`} />
                            <div>
                                <strong>{isVerified ? "Identité vérifiée" : "En attente de vérification"}</strong>
                                {!isVerified && !verifying &&
                                    <span style={{ fontSize: 12, opacity: 0.7, display: "block" }}>Cliquez sur « Vérifier mon identité » pour continuer</span>}
                            </div>
                        </div>

                        {/* Global errors */}
                        {globalError && (
                            <div className="alert error" style={{ marginBottom: 16 }}>
                                <span className="alert-icon">⚠</span>
                                <span style={{ whiteSpace: "pre-line" }}>{globalError}</span>
                            </div>
                        )}


                        {/* Loading */}
                        {electionsLoading && (
                            <div className="loading-center">
                                <div className="spinner" style={{ width: 32, height: 32 }} />
                                <span className="loading-text">Chargement des élections…</span>
                            </div>
                        )}

                        {/* Main content */}
                        {!electionsLoading && elections.length > 0 && (
                            <form onSubmit={handleSubmit}>
                                <VerificationPanel
                                    videoRef={videoRef}
                                    webcamAllowed={webcamAllowed}
                                    isVerified={isVerified}
                                    verifying={verifying}
                                    onVerify={captureAndVerify}
                                    error={verificationError}
                                    detailedError={verificationDetailedError}
                                />

                                {elections.map((election) => (
                                    <ElectionItem
                                        key={election.election_id}
                                        election={election}
                                        selectedElectionId={selectedElectionId}
                                        selectedChoice={selectedChoice}
                                        onSelectCandidate={handleSelectCandidate}
                                    />
                                ))}

                                <div className="divider" />

                                <button
                                    type="submit"
                                    className="btn btn-gold btn-full"
                                    disabled={!isVerified}
                                >
                                    {!isVerified
                                        ? <><span>🔒</span> Vérification requise</>
                                        : <><span>🗳</span> Soumettre mon vote</>}
                                </button>
                            </form>
                        )}

                        {/* Empty */}
                        {!electionsLoading && elections.length === 0 && (
                            <div className="empty-state">
                                <div className="empty-icon">🗓</div>
                                <p className="empty-text">Aucune élection active pour le moment.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Success dialog */}
            {successDialogOpen && (
                <div className="dialog-overlay" onClick={handleDialogClose}>
                    <div className="dialog-box" onClick={e => e.stopPropagation()}>
                        <span className="dialog-icon">✅</span>
                        <h2 className="dialog-title">Vote enregistré</h2>
                        <p className="dialog-body">
                            Votre vote a été soumis avec succès et comptabilisé de manière sécurisée. Merci pour votre participation.
                        </p>
                        <button className="btn btn-gold btn-full" onClick={handleDialogClose}>
                            Terminer
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}