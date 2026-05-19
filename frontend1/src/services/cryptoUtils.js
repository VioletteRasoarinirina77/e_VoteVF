// src/services/cryptoUtils.js
import CryptoJS from "crypto-js";

// Clé secrète pour déchiffrer les votes
// ⚠️ À ne pas exposer en production !
const SECRET_KEY = "ma_cle_secrete_pour_test"; // doit correspondre à celle utilisée côté backend

/**
 * Déchiffrer un vote chiffré
 * @param {string} voteChiffre - vote reçu depuis l'API
 * @returns {string} vote décrypté
 */
export const decryptVote = (voteChiffre) => {
    try {
        const bytes = CryptoJS.AES.decrypt(voteChiffre, SECRET_KEY);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);
        return decrypted;
    } catch (err) {
        console.error("Erreur lors du déchiffrement :", err);
        return "[Erreur déchiffrement]";
    }
};

/**
 * Fonction optionnelle pour chiffrer un vote (test)
 * @param {string} choix 
 * @returns {string} vote chiffré
 */
export const encryptVote = (choix) => {
    try {
        return CryptoJS.AES.encrypt(choix, SECRET_KEY).toString();
    } catch (err) {
        console.error("Erreur lors du chiffrement :", err);
        return "";
    }
};
