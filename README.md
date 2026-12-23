# Mensetsu AI — Free Japanese Interview Practice System

**Mensetsu AI** is a Japanese (and English) mock interview application built with a **Thin Client + Free-Tier Cloud APIs** architecture, designed to run smoothly on low-spec machines at **$0 cost**.

## Architecture & Free-Tier Tech Stack

| Component | Free-Tier Solution | Notes |
| --- | --- | --- |
| **JD URL Extraction** | **Jina Reader** (`https://r.jina.ai/<URL>`) | Automatically parses job descriptions into clean Markdown; falls back to pasting raw text if the site blocks bots. |
| **LLM Engine** | **Gemini API Free Tier** (`gemini-3.5-flash-lite` / `gemini-3.8-flash`) | Uses **Structured Output (JSON Schema)** across all 3 stages: Interview Planning, Turn-by-Turn Control, and Post-Interview Evaluation. |
| **Speech-to-Text (STT)** | **Web Speech API** (`ja-JP` / `en-US`) + **Groq Whisper** (`whisper-large-v3`) | Push-to-Talk (hold `Space` or the Mic button) with live captions. |
| **Text-to-Speech (TTS)** | **Web Speech API** (Phase 1) + **Edge TTS** (Phase 2) | Supports natural Japanese Neural voices (`ja-JP-NanamiNeural`, `ja-JP-KeitaNeural`) with adjustable speed (`0.85x – 1.15x`). |
| **Decoupled Languages** | `interview_lang` (`ja-JP`, `en-US`) & `app_lang` (`vi`, `en`, `ja`) | Switch UI and feedback explanation languages on the fly without affecting the interview language. |

## Realistic Interview Flow (State Machine + Structured Output)

1. **Setup:** Choose the interview type (`Baito`, `Shukatsu`, `Tech/IT`, `Custom`), paste a JD URL or text, and configure Japanese level (`N4-N3`, `N2-N1`, `Keigo`), interviewer persona (`Friendly`, `Strict`, `Probing`), and voice.
2. **Pre-Interview Planner:** Calls Gemini **once** to generate a 6-stage interview plan tailored to the JD (e.g., for Baito: `greeting` → `motivation` → `shift_logistics` → `experience_scenario` → `reverse_question` → `closing`).
3. **Turn-by-Turn Controller:** Every response is strictly governed by a State Machine (`src/lib/stateMachine.ts`):
   - At most **2 follow-up questions (`follow_up`)** per stage — exceeding this forces a transition to the next stage.
   - Hard cap of **12 turns** so the interview wraps up cleanly, automatically locking the mic and displaying the **View Detailed Evaluation** button.
4. **Post-Interview Report:** Provides a 0–100 score, pass likelihood estimate, Japanese & Keigo correction table (`What you said` → `More natural phrasing` → `Explanation`), Japanese cultural tips, and sample answers.

---

## Local Setup (Phase 1 — 100% Frontend)

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser, click **API Settings** in the top-right corner, and enter your **Gemini API Key** (free from [Google AI Studio](https://aistudio.google.com/apikey)). The key is stored only in your browser's `localStorage`.

## Optional Backend Setup (Phase 2 — Edge TTS, Groq Whisper & CORS-Free Scraping)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Then open **API Settings** in the web app, enter `http://localhost:8000` in **Backend URL**, and select **Edge TTS** for natural Japanese Neural voices.

## Free Deployment ($0)

- **Frontend:** Push the repo to GitHub → Import into **Vercel** or **Cloudflare Pages** (Framework: Vite, Build command: `npm run build`, Output: `dist`).
- **Backend (optional):** Create a new **Docker** Space on **Hugging Face Spaces** and upload the `backend/` directory (includes a `Dockerfile` exposing port `7860`).
