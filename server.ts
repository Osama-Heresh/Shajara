import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialize Gemini client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY_MISSING");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for Arabic assistant
app.post("/api/assistant", async (req, res) => {
  const { command } = req.body;

  if (!command || typeof command !== "string") {
    return res.status(400).json({ error: "الرجاء إدخال أمر متاح" });
  }

  try {
    const ai = getGeminiClient();
    const systemPrompt = `أنت مساعد ذكي متخصص في تحليل الأوامر العربية لإدارة شجرة العائلة.
مهمتك هي قراءة الأمر العربي وتحليله وإرجاع كائن JSON فقط يصف العملية المطلوبة بدقة تامة.

يجب أن يطابق كائن JSON هذا الهيكل بالكامل:
{
  "action": "ADD_SON" | "ADD_BROTHER" | "DELETE_MEMBER" | "UPDATE_STATUS" | "RENAME_MEMBER",
  "payload": {
    "targetName": "اسم الشخص المستهدف بالعملية",
    "name": "الاسم الجديد، أو اسم الابن المضاف، أو اسم الأخ المضاف",
    "status": "alive" | "deceased" (تستخدم فقط عند تغيير الحالة)
  }
}

أمثلة دقيقة:
- "أضف ابناً اسمه أحمد إلى عبدالله" -> {"action": "ADD_SON", "payload": {"targetName": "عبدالله", "name": "أحمد"}}
- "أضف أخاً اسمه محمود إلى خالد" -> {"action": "ADD_BROTHER", "payload": {"targetName": "خالد", "name": "محمود"}}
- "غير اسم محمد إلى أحمد" -> {"action": "RENAME_MEMBER", "payload": {"targetName": "محمد", "name": "أحمد"}}
- "اجعل عبدالله متوفى" -> {"action": "UPDATE_STATUS", "payload": {"targetName": "عبدالله", "status": "deceased"}}
- "اجعل عبدالله حي" -> {"action": "UPDATE_STATUS", "payload": {"targetName": "عبدالله", "status": "alive"}}
- "احذف أحمد" -> {"action": "DELETE_MEMBER", "payload": {"targetName": "أحمد"}}

ملاحظات:
- لا تقم بتخمين معلومات إضافية.
- أرجع فقط كائن JSON خالص بدون علامات تفريغ أوماركداون أو أي نصوص أخرى.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: `${systemPrompt}\n\nالأمر العربي المراد تحليله: "${command}"` }] }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "";
    try {
      const parsed = JSON.parse(text.trim());
      return res.json(parsed);
    } catch (parseError) {
      console.error("JSON parsing error:", text, parseError);
      return res.status(500).json({ error: "فشل في معالجة الرد من الذكاء الاصطناعي بشكل سليم" });
    }
  } catch (error: any) {
    console.error("Gemini API error:", error);
    if (error.message === "GEMINI_API_KEY_MISSING") {
      return res.status(400).json({
        error: "مفتاح API الخاص بـ Gemini غير متوفر. الرجاء إضافته في لوحة الإعدادات/الأسرار (Secrets)."
      });
    }
    return res.status(500).json({ error: "حدث خطأ أثناء معالجة الأمر بالذكاء الاصطناعي" });
  }
});

// Setup Vite development server or production static serving
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

setupVite();
