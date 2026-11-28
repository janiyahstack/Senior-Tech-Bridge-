const { put } = require("@vercel/blob");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed."
    });
  }

  try {
    const post = req.body;

    if (!post.name || !post.contribution) {
      return res.status(400).json({
        message: "Name and contribution are required."
      });
    }

    if (post.picture) {
      const validPicture =
        /^data:image\/(png|jpeg|webp);base64,/i.test(post.picture);

      if (!validPicture || post.picture.length > 3 * 1024 * 1024) {
        return res.status(400).json({
          message: "Invalid or too-large picture."
        });
      }
    }

    const newPost = {
      id: Date.now(),
      date: new Date().toISOString(),
      name: post.name,
      contribution: post.contribution,
      link: post.link || "",
      picture: post.picture || null
    };

    await put(
      `submissions/${newPost.id}.json`,
      JSON.stringify(newPost),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false
      }
    );

    return res.status(200).json({
      message: "Submission saved."
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Could not save submission."
    });
  }
};
