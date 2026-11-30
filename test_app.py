"""Smoke tests: the server serves the widget, and the pipeline builds. No API calls are made."""

import os

os.environ.setdefault("DEEPGRAM_API_KEY", "test")
os.environ.setdefault("OPENAI_API_KEY", "test")
os.environ.setdefault("CARTESIA_API_KEY", "test")

from fastapi.testclient import TestClient  # noqa: E402
from pipecat.transports.smallwebrtc.connection import SmallWebRTCConnection  # noqa: E402

from bot import build_task  # noqa: E402
from server import app  # noqa: E402


def test_serves_demo_and_widget():
    client = TestClient(app)
    assert client.get("/").status_code == 200
    r = client.get("/widget.js")
    assert r.status_code == 200
    assert "javascript" in r.headers["content-type"]


def test_pipeline_builds():
    task, transport = build_task(SmallWebRTCConnection())
    assert task is not None and transport is not None
