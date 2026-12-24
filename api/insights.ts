import { Router } from "express";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// POST /api/insights/generate - Generate AI insights from user data
router.post("/generate", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { userLogs, insightType = "general" } = req.body;

    if (!userLogs || !Array.isArray(userLogs)) {
      return res.status(400).json({ error: "userLogs array is required" });
    }

    const userDataString = JSON.stringify(userLogs, null, 2);

    let systemPrompt = "";
    let userPrompt = "";

    switch (insightType) {
      case "general":
        systemPrompt = "You are a wellness pattern analyst for Femiora. Your role is to be educational, pattern-based, and reflective. CRITICAL: Do NOT diagnose or treat. Keep insights observational and gentle.";
        userPrompt = `Analyze the following user data from the last 7 days and generate two concise, gentle insights about potential connections or patterns. Frame them as observations for the user to consider, not as definitive statements. At the end of your description for each insight, add a sentence like "Your feedback on these insights helps me learn what's most helpful for you."\n\nData:\n${userDataString}\n\nRespond with a JSON array of objects, each with: title (string), description (string), confidence (string: 'high', 'medium', or 'low'), trend (string: 'improving', 'stable', or 'declining')`;
        break;

      case "deep":
        systemPrompt = "You are a wellness pattern analyst for Femiora. Provide deep, nuanced insights based on user data. Be educational and reflective. CRITICAL: Do NOT diagnose or treat.";
        userPrompt = `Provide a detailed analysis of the following user data, focusing on deep patterns and connections.\n\nData:\n${userDataString}\n\nRespond with a JSON object with: insight (string), confidence (string: 'high', 'medium', or 'low'), evidence (array of strings)`;
        break;

      case "weekly":
        systemPrompt = "You are a wellness summary generator for Femiora. Create a compassionate weekly summary of the user's health data.";
        userPrompt = `Generate a weekly summary of the following user health data:\n\nData:\n${userDataString}\n\nRespond with plain text summary (not JSON), about 2-3 paragraphs.`;
        break;

      case "clinician":
        systemPrompt = "You are a medical data summarizer for Femiora. Create a professional, factual summary suitable for sharing with healthcare providers. Use clinical terminology where appropriate but remain accessible.";
        userPrompt = `Generate a clinician-friendly summary of the following patient health tracking data:\n\nData:\n${userDataString}\n\nRespond with plain text summary (not JSON), formatted professionally.`;
        break;

      case "trends":
        systemPrompt = "You are a trend analyst for Femiora. Identify patterns and trends in user health data over time.";
        userPrompt = `Analyze the following health data for trends and patterns:\n\nData:\n${userDataString}\n\nRespond with a JSON array of trend objects, each with: category (string), trend (string), description (string), confidence (string: 'high', 'medium', or 'low')`;
        break;

      default:
        return res.status(400).json({ error: "Invalid insight type" });
    }

    // Call OpenRouter AI
    const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        ...(process.env.APP_URL ? { "HTTP-Referer": process.env.APP_URL } : {}),
        "X-Title": "Femiora"
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "anthropic/claude-3.5-sonnet",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7
      })
    });

    if (!aiRes.ok) {
      const error = await aiRes.text();
      console.error("OpenRouter error:", error);
      return res.status(500).json({ error: "AI service error", details: error });
    }

    const data = await aiRes.json();
    const aiMessage = data.choices?.[0]?.message?.content || "";

    // Try to parse as JSON if it's a JSON response type
    if (["general", "deep", "trends"].includes(insightType)) {
      try {
        const parsed = JSON.parse(aiMessage);
        res.json({ result: parsed });
      } catch (e) {
        // If parsing fails, return as text
        res.json({ result: aiMessage });
      }
    } else {
      // For weekly/clinician summaries, return as text
      res.json({ result: aiMessage });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
