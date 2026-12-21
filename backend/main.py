import io
import os
import edge_tts
import httpx
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(
    title="Mensetsu AI — Phase 2 Helper Backend",
    description="Lightweight 0-cost FastAPI backend providing Edge TTS, Groq Whisper STT, and CORS-free Jina Reader scraping.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TtsRequest(BaseModel):
    text: str
    voice: str = "ja-JP-NanamiNeural"
    rate: str = "+0%"
    pitch: str = "+0Hz"


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/tts")
async def synthesize_speech(payload: TtsRequest):
    """Synthesize natural Japanese/English neural speech using Microsoft Edge TTS (0đ)."""
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    try:
        communicate = edge_tts.Communicate(
            text=text,
            voice=payload.voice,
            rate=payload.rate,
            pitch=payload.pitch,
        )
        audio_buffer = io.BytesIO()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_buffer.write(chunk["data"])

        audio_buffer.seek(0)
        return StreamingResponse(audio_buffer, media_type="audio/mpeg")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Edge TTS error: {exc}") from exc


@app.post("/stt")
async def transcribe_speech(
    file: UploadFile = File(...),
    language: str = Form("ja"),
    prompt: str = Form(""),
):
    """Transcribe candidate audio using Groq Whisper (whisper-large-v3) free tier."""
    groq_api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not groq_api_key:
        raise HTTPException(
            status_code=500,
            detail="GROQ_API_KEY is not configured on the backend server.",
        )

    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file")

    form_data = {
        "model": "whisper-large-v3",
        "language": language,
        "temperature": "0",
    }
    if prompt.strip():
        form_data["prompt"] = prompt.strip()

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {groq_api_key}"},
            data=form_data,
            files={
                "file": (
                    file.filename or "audio.webm",
                    audio_bytes,
                    file.content_type or "audio/webm",
                )
            },
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=resp.status_code,
            detail=f"Groq Whisper error: {resp.text[:300]}",
        )

    data = resp.json()
    return {"text": data.get("text", "").strip()}


@app.get("/scrape")
async def scrape_job_description(url: str = Query(..., description="Job posting URL")):
    """Proxy Jina Reader (r.jina.ai) server-side to avoid browser CORS errors."""
    target = url.strip()
    if not target.startswith(("http://", "https://")):
        target = f"https://{target}"

    jina_url = f"https://r.jina.ai/{target}"
    async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
        resp = await client.get(jina_url, headers={"Accept": "text/plain"})

    if resp.status_code != 200:
        raise HTTPException(
            status_code=resp.status_code,
            detail=f"Jina Reader returned HTTP {resp.status_code}",
        )

    return {"content": resp.text.strip()[:8000]}
