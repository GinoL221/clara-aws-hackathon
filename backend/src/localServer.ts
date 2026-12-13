import { createServer } from "node:http";
import { handleApiRequest } from "./router.js";

const PORT = Number(process.env.PORT || 3001);
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

const server = createServer((req, res) => {
  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return;
  }

  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", async () => {
    const rawBody = chunks.length > 0 ? Buffer.concat(chunks).toString("utf8") : null;
    const result = await handleApiRequest({
      method: req.method ?? "GET",
      path: req.url ?? "/",
      body: rawBody
    });
    res.writeHead(result.statusCode, { ...result.headers, ...corsHeaders });
    res.end(result.body);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Clara local backend listening on http://127.0.0.1:${PORT}`);
});
