const express = require("express");
const path = require("path");
const proxyFactory = require("./proxyFactory");

const app = express();
const PORT = process.env.PORT || 3001;

let lastTarget = null;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// GET /proxy – Form səhifəsi
app.get("/proxy", (req, res) => {
  res.render("index", { error: null });
});

// POST /proxy – Domaini qəbul edir
app.post("/proxy", (req, res) => {
  const inputUrl = req.body.domain?.trim();

  try {
    const url = new URL(
      inputUrl.startsWith("http") ? inputUrl : `https://${inputUrl}`
    );
    lastTarget = url.origin;
    res.redirect("/");
  } catch (err) {
    res.render("index", { error: "Düzgün URL daxil edin." });
  }
});

// GET / – Sayt proxy-lənsin
app.use("/", (req, res, next) => {
  if (!lastTarget) {
    return res.redirect("/proxy");
  }
  proxyFactory(lastTarget)(req, res, next);
});

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
