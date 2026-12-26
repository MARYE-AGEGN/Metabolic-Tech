function getCleanGeminiKey(): string {
  const raw = process.env.GEMINI_API_KEY?.trim() || "";
  const cleaned = raw.replace(/^["']|["']$/g, "").trim();
  return cleaned === "MY_GEMINI_API_KEY" ? "" : cleaned;
}

export default function handler(_req: any, res: any) {
  const geminiConfigured = Boolean(getCleanGeminiKey());
  const model = (process.env.GEMINI_MODEL || "gemini-flash-latest").trim();

  return res.status(200).json({
    ok: true,
    geminiConfigured,
    model,
    runtime: "vercel",
  });
}
