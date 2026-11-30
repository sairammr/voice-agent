"""FastAPI server: WebRTC signaling for the voice agent plus the embeddable widget."""

import asyncio
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pipecat.transports.smallwebrtc.request_handler import (
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)

load_dotenv()

from bot import run_bot  # noqa: E402  (needs env loaded first)

STATIC = Path(__file__).parent / "static"

app = FastAPI(title="voice-agent")
# The widget is meant to be embedded on other sites, so the signaling API is open to any origin.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
handler = SmallWebRTCRequestHandler()
bots: set[asyncio.Task] = set()


async def start_bot(connection) -> None:
    t = asyncio.create_task(run_bot(connection))
    bots.add(t)
    t.add_done_callback(bots.discard)


@app.post("/api/offer")
async def offer(request: Request):
    body = await request.json()
    return await handler.handle_web_request(SmallWebRTCRequest.from_dict(body), start_bot)


@app.get("/")
async def index():
    return FileResponse(STATIC / "index.html")


@app.get("/widget.js")
async def widget():
    return FileResponse(STATIC / "widget.js", media_type="application/javascript")


if __name__ == "__main__":
    import os

    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "7860")))
