// This is a simple base62 encoder for generating short IDs
const base62Alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

const generateShortId = () => {
    let shortId = '';
    const length = 6; // We can adjust the length if needed

    for (let i = 0; i < length; i++) {
        const randomIndex = Math.floor(Math.random() * base62Alphabet.length);
        shortId += base62Alphabet.charAt(randomIndex);
    }
    return shortId;
};

module.exports = { generateShortId };