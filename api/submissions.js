
const { list, get } = require("@vercel/blob");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      message: "Method not allowed."
    });
  }

  try {
    const { blobs } = await list({
      prefix: "submissions/",
      access: "private"
    });

    const posts = await Promise.all(
      blobs.map(async (blob) => {
        const result = await get(blob.pathname, {
          access: "private"
        });

        if (!result || result.statusCode !== 200) {
          return null;
        }

        const content = await new Response(result.stream).text();

        return JSON.parse(content);
      })
    );

    const validPosts = posts
      .filter(Boolean)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).json(validPosts);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Could not retrieve submissions."
    });
  }
};
