const validUrl = require("valid-url");
const { URLModel } = require("../../shared/models/url.model"); // Corrected Path
const { generateShortId } = require("./linkManager.utils");

const baseUrl = process.env.BASEURI;

const generateUniqueShortId = async () => {
    let shortId;
    let existingURL;
    do {
        shortId = generateShortId();
        existingURL = await URLModel.findOne({ urlCode: shortId });
    } while (existingURL);
    return shortId;
};

exports.createShortLink = async (req, res) => {
    const { longUrl } = req.body;
    const userId = req.user.id;

    if (!validUrl.isUri(longUrl)) {
        return res.status(400).json({ error: "Invalid long URL" });
    }

    try {
        const generatedCode = await generateUniqueShortId();
        const shortUrl = `${baseUrl}/${generatedCode}`;
        const newURL = new URLModel({
            user: userId,
            urlCode: generatedCode,
            longUrl,
            shortUrl,
        });
        await newURL.save();
        res.status(201).json(newURL);
    } catch (error) {
        console.error('Error creating link:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.getLinks = async (req, res) => {
    try {
        const links = await URLModel.find({ user: req.user.id }).sort({ date: -1 });
        res.json(links);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// PUT /api/links/:id
exports.updateLink = async (req, res) => {
    const { longUrl } = req.body;
    try {
        let link = await URLModel.findById(req.params.id);
        if (!link) return res.status(404).json({ msg: 'Link not found' });

        // Ensure user owns the link
        if (link.user.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }
        
        // Update the longUrl and save
        link.longUrl = longUrl;
        await link.save();

        // Bonus: Clear the Redis cache for this link if you are using it
        // await redisClient.del(`url:${link.urlCode}`);

        res.json(link);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};