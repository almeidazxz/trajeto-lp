const webpush = require("web-push");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("POST only");
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    webpush.setVapidDetails("mailto:eduardoallmeida.b@gmail.com", b.pub, b.priv);
    await webpush.sendNotification(b.sub, JSON.stringify({ title: b.title, body: b.body, url: b.url }));
    res.status(200).send("ok");
  } catch (e) { res.status(500).send(String((e && e.body) || e)); }
};
