const httpProxy = require("http-proxy");
const { HttpsProxyAgent } = require("https-proxy-agent");

const UPSTREAM_PROXY = "http://qxPnee6Vj7F30KbJ:wifi;us;;;@proxy.soax.com:9000";

const agent = new HttpsProxyAgent(UPSTREAM_PROXY);

const proxyFactory = (targetUrl) => {
  const proxy = httpProxy.createProxyServer({
    target: targetUrl,
    changeOrigin: true,
    agent,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    },
  });

  return (req, res) => {
    proxy.web(req, res, {}, (err) => {
      console.error("Proxy error:", err.message);
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Proxy error occurred.");
    });
  };
};

module.exports = proxyFactory;
