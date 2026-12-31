export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const FAL_KEY = process.env.FAL_KEY;
  const MODEL = process.env.FAL_MODEL || "fal-ai/ltx-2.3/text-to-video/fast";

  if (!FAL_KEY) {
    return res.status(503).json({ error: "FAL_KEY is missing" });
  }

  try {
    const {
      prompt,
      style = "Cinematic",
      ratio = "16:9",
      duration = 6,
      quality = "1080p"
    } = req.body || {};

    if (typeof prompt !== "string" || prompt.trim().length < 3) {
      return res.status(400).json({ error: "Please enter a valid prompt" });
    }

    const response = await fetch(`https://queue.fal.run/${MODEL}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${FAL_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt: `${style} style. ${prompt.trim()}`,
        duration: Number(duration),
        resolution: quality,
        aspect_ratio: ratio,
        fps: 25,
        generate_audio: true,
        enable_safety_checker: true
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.detail || data.message || "Video request failed"
      });
    }

    return res.status(200).json({
      jobId: data.request_id
    });

  } catch (error) {
    return res.status(500).json({
      error: "Server error while generating video"
    });
  }
}
