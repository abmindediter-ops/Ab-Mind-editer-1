import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
const FAL_KEY = process.env.FAL_KEY;
const MODEL = process.env.FAL_MODEL || "fal-ai/ltx-2.3/text-to-video/fast";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const jobs = new Map();

app.post("/api/generate", async (req, res) => {
  try {
    if (!FAL_KEY) return res.status(503).json({ error: "AI engine is not configured yet. Add FAL_KEY to the server environment." });
    const { prompt, style = "Cinematic", ratio = "16:9", duration = 6, quality = "1080p" } = req.body || {};
    if (typeof prompt !== "string" || prompt.trim().length < 3 || prompt.length > 5000) {
      return res.status(400).json({ error: "Prompt must be between 3 and 5,000 characters." });
    }
    const allowedDurations = [6, 8, 10, 12, 14, 16, 18, 20];
    const safeDuration = allowedDurations.includes(Number(duration)) ? Number(duration) : 6;
    const safeRatio = ["16:9", "9:16"].includes(ratio) ? ratio : "16:9";
    const safeResolution = ["1080p", "1440p", "2160p"].includes(quality) ? quality : "1080p";
    const fullPrompt = `${style} style. ${prompt.trim()}`;
    const upstream = await fetch(`https://queue.fal.run/${MODEL}`, {
      method: "POST",
      headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: fullPrompt,
        duration: safeDuration,
        resolution: safeResolution,
        aspect_ratio: safeRatio,
        fps: 25,
        generate_audio: true,
        enable_safety_checker: true
      })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: payload.detail || payload.message || "The AI provider rejected the request. Check your account, credits and model access." });
    }
    const id = crypto.randomUUID();
    jobs.set(id, {
      requestId: payload.request_id,
      statusUrl: payload.status_url,
      responseUrl: payload.response_url,
      status: "queued",
      createdAt: Date.now()
    });
    res.json({ jobId: id });
  } catch (e) {
    res.status(500).json({ error: "Server error while submitting the video request." });
  }
});

app.get("/api/status/:id", async (req, res) => {
  try {
    const job = jobs.get(req.params.id);
    if (!job) return res.status(404).json({ error: "Video job not found. It may have expired after a server restart." });
    if (job.status === "completed") return res.json({ status: "completed", progress: 100, videoUrl: job.videoUrl });
    if (job.status === "failed") return res.json({ status: "failed", error: job.error });

    const check = await fetch(job.statusUrl, { headers: { "Authorization": `Key ${FAL_KEY}` } });
    const state = await check.json().catch(() => ({}));
    if (!check.ok) return res.status(check.status).json({ error: state.detail || "Could not read provider status." });

    if (state.status === "IN_QUEUE") {
      job.status = "queued";
      return res.json({ status: "queued", progress: 12, queuePosition: state.queue_position });
    }
    if (state.status === "IN_PROGRESS") {
      job.status = "processing";
      return res.json({ status: "processing", progress: 55 });
    }
    if (state.status === "COMPLETED") {
      if (state.error) {
        job.status = "failed"; job.error = state.error;
        return res.json({ status: "failed", error: job.error });
      }
      const resultResponse = await fetch(job.responseUrl, { headers: { "Authorization": `Key ${FAL_KEY}` } });
      const result = await resultResponse.json().catch(() => ({}));
      const videoUrl = result?.video?.url || result?.videos?.[0]?.url;
      if (!resultResponse.ok || !videoUrl) {
        job.status = "failed"; job.error = "Provider finished but did not return a video URL.";
        return res.json({ status: "failed", error: job.error });
      }
      job.status = "completed"; job.videoUrl = videoUrl;
      return res.json({ status: "completed", progress: 100, videoUrl });
    }
    res.json({ status: "processing", progress: 25 });
  } catch (e) {
    res.status(500).json({ error: "Server error while checking video status." });
  }
});

app.listen(PORT, () => console.log(`AB Mind Editor running on http://localhost:${PORT}`));
