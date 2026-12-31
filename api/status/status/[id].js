export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const FAL_KEY = process.env.FAL_KEY;
  const MODEL = process.env.FAL_MODEL || "fal-ai/ltx-2.3/text-to-video/fast";
  const requestId = req.query.id;

  if (!FAL_KEY) {
    return res.status(503).json({ error: "FAL_KEY is missing" });
  }

  if (!requestId) {
    return res.status(400).json({ error: "Missing request ID" });
  }

  try {
    const base = `https://queue.fal.run/${MODEL}`;
    const response = await fetch(`${base}/requests/${requestId}/status`, {
      headers: { Authorization: `Key ${FAL_KEY}` }
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: "Status check failed" });
    }

    if (data.status !== "COMPLETED") {
      return res.status(200).json({ status: data.status });
    }

    const resultResponse = await fetch(
      `${base}/requests/${requestId}`,
      { headers: { Authorization: `Key ${FAL_KEY}` } }
    );

    const result = await resultResponse.json();

    if (!resultResponse.ok) {
      return res.status(resultResponse.status).json({ error: "Result fetch failed" });
    }

    return res.status(200).json({
      status: "COMPLETED",
      videoUrl: result.video?.url || result.video_url || result.data?.video?.url
    });
  } catch (error) {
    return res.status(500).json({ error: "Status server error" });
  }
}
