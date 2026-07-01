import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client with standard user agent telemetry
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// REST API for Math AI assistant
app.post("/api/ai/explain", async (req, res) => {
  try {
    const { topic, grade, type = "explain" } = req.body;
    if (!topic || !grade) {
      return res.status(400).json({ error: "Missing topic or grade parameters" });
    }

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured. Please set it up in the Secrets panel.",
      });
    }

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "explain") {
      systemPrompt = "Bạn là một giáo viên dạy Toán Trung học Phổ thông (THPT) Việt Nam cực kỳ xuất sắc, am hiểu chương trình GDPT 2018. Phong cách giảng dạy của bạn lôi cuốn, dễ hiểu, trực quan và khoa học.";
      userPrompt = `Hãy giải thích chi tiết chủ đề Toán học: "${topic}" (Chương trình Lớp ${grade}) cho học sinh THPT.
Yêu cầu định dạng Markdown đẹp, chuyên nghiệp:
1. **Khái niệm cốt lõi**: Định nghĩa ngắn gọn, trực quan, không rườm rà.
2. **Ý nghĩa & Bản chất**: Tại sao chúng ta lại cần học khái niệm này? Bản chất của nó là gì?
3. **Công thức quan trọng**: Liệt kê các công thức chủ chốt dưới dạng trực quan.
4. **Ví dụ minh họa**: Một ví dụ thực tế đơn giản kèm lời giải từng bước cực kỳ rõ ràng.
5. **Mẹo ghi nhớ nhanh**: Cách nhớ lâu, mẹo làm bài thi hiệu quả.`;
    } else if (type === "quiz") {
      systemPrompt = "Bạn là chuyên gia khảo thí và biên soạn đề thi Toán THPT Quốc gia tại Việt Nam. Bạn có khả năng ra đề kiểm tra trắc nghiệm cực hay, bám sát thực tế và phân hóa năng lực học sinh.";
      userPrompt = `Hãy thiết kế 3 câu hỏi trắc nghiệm Toán học (chọn 1 đáp án đúng trong 4 lựa chọn A, B, C, D) cho chủ đề: "${topic}" (Lớp ${grade}).
Yêu cầu xuất ra định dạng Markdown:
- Mỗi câu hỏi gồm đề bài rõ ràng, 4 đáp án A, B, C, D.
- Có mục **ĐÁP ÁN & HƯỚNG DẪN CHI TIẾT** ở cuối cùng, giải thích tại sao chọn đáp án đó một cách thuyết phục nhất.
- Đảm bảo câu hỏi có tính thực tế hoặc tư duy sâu sắc, không quá rập khuôn.`;
    } else {
      systemPrompt = "Bạn là một nhà toán học ứng dụng và chuyên gia công nghệ. Bạn luôn tìm thấy sự kết nối tuyệt vời giữa toán học lý thuyết và thế giới thực tế, từ công nghệ phần mềm, AI, vũ trụ, đến tài chính và cuộc sống hàng ngày.";
      userPrompt = `Hãy viết một bài báo ngắn, hấp dẫn kể về 3 ứng dụng thực tế đỉnh cao của chủ đề: "${topic}" (Lớp ${grade}) trong thế giới hiện đại (ví dụ: công nghệ AI, đồ họa máy tính, tối ưu hóa giao thông, mật mã học, y học, kinh tế...).
Yêu cầu định dạng Markdown:
- Mỗi ứng dụng có tiêu đề hấp dẫn, sinh động.
- Giải thích rõ ràng toán học đã giúp giải quyết vấn đề thực tế đó như thế nào bằng ngôn ngữ dễ hiểu đối với học sinh cấp 3.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      },
    });

    return res.json({ result: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return res.status(500).json({ error: error.message || "Internal Server Error" });
  }
});

// Setup Vite Dev Server / Static Asset delivery
async function startServer() {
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
