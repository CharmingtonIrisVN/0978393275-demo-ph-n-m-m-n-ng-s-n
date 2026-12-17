import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import { registerSupabaseRoutes } from "./server/supabaseBackend.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "MY_GEMINI_API_KEY" && key.length > 10);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  registerSupabaseRoutes(app);

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: hasValidGeminiKey(),
      mode: hasValidGeminiKey() ? "gemini" : "demo",
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/ai/chat", async (req, res) => {
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    const contextSummary = typeof req.body?.contextSummary === "string" ? req.body.contextSummary : "";
    const lang = req.body?.lang === "en" ? "en" : "vi";

    if (!prompt) {
      res.status(400).json({ error: "Vui lòng nhập câu hỏi hoặc yêu cầu." });
      return;
    }

    if (!hasValidGeminiKey()) {
      res.json({
        configured: false,
        mode: "simulation",
        message: "GEMINI_API_KEY chưa được cấu hình. Đang chạy ở chế độ AI SIMULATION – DỮ LIỆU DEMO.",
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const systemInstruction =
        lang === "en"
          ? "You are NASANI AGRI AI, an enterprise agricultural ERP analyst. Answer concisely using ONLY the provided live ERP metrics. Never invent data or fake certifications."
          : "Bạn là NASANI AGRI AI, chuyên gia phân tích dữ liệu ERP nông sản. Hãy trả lời chính xác, chuyên nghiệp bằng tiếng Việt dựa trên số liệu ERP được cung cấp. Không bịa đặt số liệu hoặc chứng nhận chưa có trong dữ liệu.";

      const fullInput = contextSummary
        ? `Dữ liệu ERP hiện tại:\n${contextSummary}\n\nYêu cầu của người dùng:\n${prompt}`
        : prompt;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: fullInput,
        system_instruction: systemInstruction,
        store: false,
      });

      res.json({
        configured: true,
        mode: "gemini",
        text: interaction.output_text ?? "",
      });
    } catch (err: unknown) {
      const status = typeof (err as { status?: number })?.status === "number" ? (err as { status: number }).status : 500;
      const message = err instanceof Error ? err.message : "Lỗi kết nối Gemini API.";
      res.status(status).json({
        configured: true,
        mode: "error",
        error: message,
      });
    }
  });

  app.post("/api/ai/solution-consultant", async (req, res) => {
    const survey = req.body?.survey;
    const actionType = typeof req.body?.actionType === "string" ? req.body.actionType : "proposal";

    if (!survey || typeof survey !== "object" || !String(survey.companyName || "").trim()) {
      res.status(400).json({ error: "Vui lòng nhập Tên doanh nghiệp trước khi phân tích." });
      return;
    }

    if (!hasValidGeminiKey()) {
      res.json({
        configured: false,
        mode: "demo_rules",
        message: "Chưa kết nối AI API (GEMINI_API_KEY). Sử dụng Bộ quy tắc tư vấn Demo được ghi nhãn.",
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const systemInstruction = [
        "Bạn là Chuyên gia Tư vấn Giải pháp Chuyển đổi số Nông nghiệp cao cấp của hệ sinh thái NASANI SMART AGRICULTURE ERP 2027.",
        "Nhiệm vụ: Dựa trên hồ sơ khảo sát 16 trường của doanh nghiệp nông sản để lập bản phân tích & đề xuất giải pháp thực tế bằng tiếng Việt chuyên nghiệp.",
        "QUY TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):",
        "1. KHÔNG tự động bịa đặt hay đưa ra giá trị hợp đồng, báo giá tiền tệ, lượng tìm kiếm SEO (search volume) hoặc doanh thu/lợi nhuận dự kiến dưới dạng số liệu đã xác minh.",
        "2. Nếu khách hàng không cung cấp ngân sách hoặc thông số kỹ thuật, ghi rõ 'Chưa cung cấp / Cần khảo sát bổ sung'.",
        "3. Gợi ý phân hệ dựa trên kiến trúc NASANI ERP (Farm, Procurement & Trạm cân, WMS & Kho lạnh, QC, Production & Đóng gói, QR Traceability, Sales & Báo giá, CRM Pipeline, Logistics & Export, Finance AR/AP & Giá vốn, Agri AI & Automation, Website Công khai).",
        "4. Trả về đúng định dạng JSON theo schema yêu cầu, văn phong súc tích, rõ ràng, sẵn sàng gửi khách hàng.",
      ].join("\n");

      const promptInput = [
        `Chế độ thao tác: ${actionType}`,
        `Hồ sơ khảo sát doanh nghiệp nông sản:`,
        `- Tên doanh nghiệp: ${String(survey.companyName || "")}`,
        `- Website hiện tại: ${String(survey.currentWebsite || "Chưa có")}`,
        `- Lĩnh vực kinh doanh: ${String(survey.businessSector || "")}`,
        `- Sản phẩm kinh doanh: ${String(survey.products || "")}`,
        `- Số lượng chi nhánh: ${String(survey.branchCount || "")}`,
        `- Số lượng kho: ${String(survey.warehouseCount || "")}`,
        `- Số lượng nhân sự: ${String(survey.staffCount || "")}`,
        `- Sản lượng trung bình: ${String(survey.averageVolume || "")}`,
        `- Mô hình thu mua: ${String(survey.procurementModel || "")}`,
        `- Có nhà máy hay không: ${survey.hasFactory ? "Có nhà máy sơ chế/chế biến" : "Không có nhà máy"}`,
        `- Có xuất khẩu hay không: ${survey.hasExport ? "Có xuất khẩu" : "Chủ yếu nội địa"}`,
        `- Thị trường mục tiêu: ${String(survey.targetMarkets || "")}`,
        `- Phần mềm đang sử dụng: ${String(survey.currentSoftware || "")}`,
        `- Khó khăn hiện tại: ${String(survey.currentPainPoints || "")}`,
        `- Nhu cầu phát triển: ${String(survey.growthNeeds || "")}`,
        `- Ngân sách dự kiến khách cung cấp: ${String(survey.expectedBudget || "Khách hàng chưa cung cấp")}`,
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              businessModelAnalysis: { type: "string" },
              surveyIssues: { type: "array", items: { type: "string" } },
              recommendedWebsite: { type: "string" },
              recommendedSoftware: { type: "string" },
              priorityModules: { type: "array", items: { type: "string" } },
              moduleDescriptions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    moduleName: { type: "string" },
                    priority: { type: "string" },
                    purpose: { type: "string" },
                  },
                  required: ["moduleName", "priority", "purpose"],
                },
              },
              departmentBenefits: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    department: { type: "string" },
                    benefit: { type: "string" },
                  },
                  required: ["department", "benefit"],
                },
              },
              proposedWorkflow: { type: "array", items: { type: "string" } },
              seoSuggestions: { type: "array", items: { type: "string" } },
              marketingKeywords: { type: "array", items: { type: "string" } },
              marketingPlatforms: { type: "array", items: { type: "string" } },
              implementationPhases: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    phase: { type: "string" },
                    timelineNote: { type: "string" },
                    scope: { type: "string" },
                  },
                  required: ["phase", "timelineNote", "scope"],
                },
              },
              zaloPitch: { type: "string" },
              emailPitch: { type: "string" },
              partnerDiscoveryQuestions: { type: "array", items: { type: "string" } },
              evaluationKpis: { type: "array", items: { type: "string" } },
            },
            required: [
              "businessModelAnalysis",
              "surveyIssues",
              "recommendedWebsite",
              "recommendedSoftware",
              "priorityModules",
              "moduleDescriptions",
              "departmentBenefits",
              "proposedWorkflow",
              "seoSuggestions",
              "marketingKeywords",
              "marketingPlatforms",
              "implementationPhases",
              "zaloPitch",
              "emailPitch",
              "partnerDiscoveryQuestions",
              "evaluationKpis",
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawText);
      res.json({
        configured: true,
        mode: "gemini",
        proposal: parsed,
      });
    } catch (err: unknown) {
      const status =
        typeof (err as { status?: number })?.status === "number"
          ? (err as { status: number }).status
          : 500;
      const message = err instanceof Error ? err.message : "Lỗi kết nối Gemini API.";
      res.status(status).json({
        configured: true,
        mode: "error",
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NASANI SMART AGRICULTURE ERP 2027 listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
