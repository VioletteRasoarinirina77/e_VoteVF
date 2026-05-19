const BASE_URL = "http://localhost:8000";

export const getCandidatImageUrl = (imagePath) => {
    if (!imagePath) {
        console.log("Aucune image path, utilisation du placeholder");
        return "/placeholder-candidate.jpg";
    }

    const imageUrl = `${BASE_URL}/candidats/images/${imagePath}`;
    console.log("URL image générée:", imageUrl);
    return imageUrl;
};

export const PLACEHOLDER_IMAGE = "/placeholder-candidate.jpg";

// Fonction pour tester les URLs
export const testImageUrl = async (imageUrl) => {
    try {
        const response = await fetch(imageUrl, { method: 'HEAD' });
        console.log(`Test URL: ${imageUrl} - Status: ${response.status}`);
        return response.ok;
    } catch (error) {
        console.error(`Erreur test URL: ${imageUrl} - ${error}`);
        return false;
    }
};