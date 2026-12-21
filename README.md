# Mensetsu AI — Hệ thống luyện phỏng vấn tiếng Nhật 0đ

**Mensetsu AI** là ứng dụng mô phỏng phỏng vấn tiếng Nhật (và tiếng Anh) theo kiến trúc **Thin Client + Free-Tier Cloud APIs**, chạy mượt trên máy yếu với chi phí **0đ**.

## Kiến trúc & Tech Stack 0đ

| Thành phần | Giải pháp 0đ | Ghi chú |
| --- | --- | --- |
| **Đọc JD từ link** | **Jina Reader** (`https://r.jina.ai/<URL>`) | Tự động bóc tách JD dạng Markdown sạch; tự fallback sang ô dán text nếu web chặn bot. |
| **Não bộ (LLM)** | **Gemini API Free Tier** (`gemini-2.5-flash` / `gemini-2.5-flash-lite`) | Dùng **Structured Output (JSON Schema)** cho cả 3 giai đoạn: Lập kịch bản, Điều phối từng lượt, và Chấm điểm cuối buổi. |
| **Nghe giọng nói (STT)** | **Web Speech API** (`ja-JP` / `en-US`) + **Groq Whisper** (`whisper-large-v3`) | Push-to-Talk (giữ phím `Space` hoặc nút Micro) có phụ đề realtime. |
| **Đọc giọng nói (TTS)** | **Web Speech API** (Giai đoạn 1) + **Edge TTS** (Giai đoạn 2) | Hỗ trợ giọng Nhật Neural tự nhiên (`ja-JP-NanamiNeural`, `ja-JP-KeitaNeural`) và chỉnh tốc độ `0.85x – 1.15x`. |
| **Đa ngôn ngữ tách biệt** | `interview_lang` (`ja-JP`, `en-US`) & `app_lang` (`vi`, `en`, `ja`) | Đổi ngôn ngữ giao diện & ngôn ngữ giải thích lỗi tức thì mà không ảnh hưởng ngôn ngữ phỏng vấn. |

## Cơ chế phỏng vấn "như thật" (State Machine + Structured Output)

1. **Setup:** Chọn loại phỏng vấn (`Baito`, `Shukatsu`, `Tech/IT`, `Tự do`), dán link hoặc nội dung JD, chọn trình độ (`N4-N3`, `N2-N1`, `Keigo`), tính cách (`Thân thiện`, `Nghiêm khắc`, `Hỏi xoáy`) và giọng nói.
2. **Pre-Interview Planner:** Gọi Gemini **1 lần duy nhất** để sinh kịch bản 6 chặng phù hợp với JD (ví dụ Baito: `greeting` → `motivation` → `shift_logistics` → `experience_scenario` → `reverse_question` → `closing`).
3. **Turn-by-Turn Controller:** Mỗi lượt trả lời được kiểm soát cứng bởi State Machine (`src/lib/stateMachine.ts`):
   - Tối đa **2 lần hỏi xoáy (`follow_up`)** cho mỗi chặng — vượt quá sẽ tự ép chuyển sang chặng kế tiếp.
   - Giới hạn tối đa **12 lượt** để đảm bảo buổi phỏng vấn kết thúc gọn gàng, tự khóa mic và hiện nút **Xem đánh giá chi tiết**.
4. **Post-Interview Report:** Chấm điểm 0–100, ước tính khả năng đậu, bảng sửa lỗi tiếng Nhật & kính ngữ (`Bạn đã nói` → `Cách nói tự nhiên hơn` → `Giải thích`), mẹo văn hóa Nhật và câu trả lời mẫu.

---

## Chạy cục bộ (Giai đoạn 1 — 100% Frontend)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`, bấm **Cài đặt API** ở góc trên bên phải và nhập **Gemini API Key** (lấy miễn phí tại [Google AI Studio](https://aistudio.google.com/apikey)). Key chỉ được lưu trong `localStorage` của trình duyệt.

## Chạy Backend tùy chọn (Giai đoạn 2 — Edge TTS, Groq Whisper & Scrape không CORS)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Sau đó mở **Cài đặt API** trên web, nhập `http://localhost:8000` vào mục **Backend URL** và chọn **Edge TTS** để dùng giọng Nhật Neural cực tự nhiên.

## Deploy miễn phí (0đ)

- **Frontend:** Push repo lên GitHub → Import vào **Vercel** hoặc **Cloudflare Pages** (Framework: Vite, Build command: `npm run build`, Output: `dist`).
- **Backend (tùy chọn):** Tạo Space mới kiểu **Docker** trên **Hugging Face Spaces**, upload thư mục `backend/` (đã có sẵn `Dockerfile` mở port `7860`).
