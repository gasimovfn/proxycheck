const dns = require("dns");
const httpProxy = require("http-proxy");
const { HttpsProxyAgent } = require("https-proxy-agent");

dns.setDefaultResultOrder("ipv4first");

const user = process.env.SOAX_USER || "qxPnee6Vj7F30KbJ";
const pass = process.env.SOAX_PASS || "wifi;us;;;";
const proxyHost = process.env.SOAX_HOST || "proxy.soax.com";
const proxyPort = process.env.SOAX_PORT || "9000";

const UPSTREAM_PROXY = `http://${encodeURIComponent(user)}:${encodeURIComponent(
  pass
)}@${proxyHost}:${proxyPort}`;

const agent = new HttpsProxyAgent(UPSTREAM_PROXY, {
  keepAlive: true,
  keepAliveMsecs: 10000,
  family: 4,
});

const HOP_BY_HOP = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "http2-settings",
  "forwarded",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-forwarded-port",
  "x-real-ip",
  "via",
  "cf-connecting-ip",
  "cf-ray",
  "cf-visitor",
  "cdn-loop",
  "true-client-ip",
];

const proxies = new Map();

const proxyFactory = (targetUrl) => {
  if (proxies.has(targetUrl)) {
    return proxies.get(targetUrl);
  }

  const proxy = httpProxy.createProxyServer({
    target: targetUrl,
    changeOrigin: true,
    agent,
    secure: false,
    xfwd: false,
    proxyTimeout: 60000,
    timeout: 60000,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    },
  });

  proxy.on("proxyReq", (proxyReq) => {
    for (const header of HOP_BY_HOP) {
      proxyReq.removeHeader(header);
    }
  });

  const sendError = (err, res) => {
    console.error("Proxy error:", err.code || "", err.message);
    if (!res || res.headersSent) return;
    const code = err.code || "UNKNOWN";
    const message = err.message || "Unknown error";
    // 502/504-ü Cloudflare öz error page-i ilə əvəz edir; 500 keçir.
    res.writeHead(500, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Proxy error</title></head>
<body style="font-family:sans-serif;padding:40px">
  <h1>Proxy error</h1>
  <p><strong>${code}</strong> — ${message.replace(/</g, "&lt;")}</p>
  <p><a href="/proxy">Yeni URL daxil et</a></p>
</body></html>`);
  };

  proxy.on("error", sendError);

  const handler = (req, res) => {
    proxy.web(req, res, {}, (err) => sendError(err, res));
  };

  proxies.set(targetUrl, handler);
  return handler;
};

module.exports = proxyFactory;
