const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const folder = __dirname;
const storage = path.join(folder, "submissions.json");

const server = http.createServer((req, res) => {
  // Homepage and writing page
  if (req.method === "GET" &&
      (req.url === "/" || req.url === "/write")) {

    const file = path.join(folder, "index.html");

    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end("Could not load page.");
      }

      res.writeHead(200, {
        "Content-Type": "text/html"
      });

      res.end(data);
    });

    return;
  }

  // CSS files
  if (req.method === "GET" &&
      (req.url === "/home.css" || req.url === "/write.css")) {

    const file = path.join(folder, req.url.slice(1));

    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end("CSS not found.");
      }

      res.writeHead(200, {
        "Content-Type": "text/css"
      });

      res.end(data);
    });

    return;
  }

  // View saved submissions as JSON
  if (req.method === "GET" && req.url === "/submissions") {
    fs.readFile(storage, (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end("Could not read submissions.");
      }

      res.writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      });

      res.end(data);
    });

    return;
  }

  // Receive a submission
  if (req.method === "POST" && req.url === "/submit") {
    let body = "";
    let tooLarge = false;

    req.on("data", chunk => {
      body += chunk;

      if (body.length > 4 * 1024 * 1024) {
        tooLarge = true;
        req.destroy();
      }
    });

    req.on("end", () => {
      if (tooLarge) return;

      try {
        const post = JSON.parse(body);

        if (!post.name || !post.contribution) {
          res.writeHead(400);
          return res.end(JSON.stringify({
            message: "Name and contribution are required."
          }));
        }

        // Validate optional picture
        if (post.picture) {
          const validPicture =
            /^data:image\/(png|jpeg|webp);base64,/i.test(post.picture);

          if (!validPicture || post.picture.length > 3 * 1024 * 1024) {
            res.writeHead(400, {
              "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
              message: "Invalid or too-large picture."
            }));
          }
        }

        fs.readFile(storage, "utf8", (err, data) => {
          if (err) {
            res.writeHead(500);
            return res.end(JSON.stringify({
              message: "Could not access storage."
            }));
          }

          const posts = JSON.parse(data);

          const newPost = {
            id: Date.now(),
            date: new Date().toISOString(),
            name: post.name,
            contribution: post.contribution,
            link: post.link || "",
            picture: post.picture || null
          };

          posts.push(newPost);

          fs.writeFile(
            storage,
            JSON.stringify(posts, null, 2),
            err => {
              if (err) {
                res.writeHead(500);
                return res.end(JSON.stringify({
                  message: "Could not save post."
                }));
              }

              res.writeHead(200, {
                "Content-Type": "application/json"
              });

              res.end(JSON.stringify({
                message: "Submission saved."
              }));
            }
          );
        });

      } catch (error) {
        res.writeHead(400, {
          "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
          message: "Invalid submission."
        }));
      }
    });

    return;
  }

  // Anything else
  res.writeHead(404);
  res.end("Page not found.");
});

server.listen(PORT, () => {
  console.log(`Website running at http://localhost:${PORT}`);
});
