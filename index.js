const express = require("express");
const path = require("path");
const proxyFactory = require("./proxyFactory");

const app = express();
const PORT = process.env.PORT || 3001;

const COOKIE_NAME = "proxy_target";

function getCookie(req, name) {
  const match = (req.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  if (!match) return null;
  try {
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return null;
  }
}

app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.status(200).send("ok");
});

app.get("/proxy", (req, res) => {
  res.render("index", { error: null });
});

app.post("/proxy", (req, res) => {
  const inputUrl = req.body.domain?.trim();

  try {
    const url = new URL(
      inputUrl.startsWith("http") ? inputUrl : `https://${inputUrl}`
    );
    const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
    res.setHeader(
      "Set-Cookie",
      `${COOKIE_NAME}=${encodeURIComponent(url.origin)}; Path=/; HttpOnly; SameSite=Lax${
        secure ? "; Secure" : ""
      }`
    );
    res.redirect("/");
  } catch (err) {
    res.render("index", { error: "Düzgün URL daxil edin." });
  }
});

app.use("/", (req, res, next) => {
  const lastTarget = getCookie(req, COOKIE_NAME);
  if (!lastTarget) {
    return res.redirect("/proxy");
  }

  let targetHost = "";
  try {
    targetHost = new URL(lastTarget).hostname;
  } catch {
    return res.redirect("/proxy");
  }

  const requestHost = (req.hostname || "").replace(/^www\./, "");
  if (targetHost.replace(/^www\./, "") === requestHost) {
    return res.status(400).send("Öz domeninizi proxy edə bilməzsiniz.");
  }

  proxyFactory(lastTarget)(req, res, next);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server is running on http://0.0.0.0:${PORT}`);
});
