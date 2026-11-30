# voice-agent

A real-time voice AI agent you can drop into any website with one script tag.

Click the floating **Talk to agent** button, speak, and the agent answers out loud. Interrupt it mid-sentence and it stops and listens.

```
browser mic ──WebRTC──▶ Deepgram STT ──▶ OpenAI LLM ──▶ Cartesia TTS ──WebRTC──▶ browser speaker
                         ▲
                 Silero VAD + Smart Turn (turn-taking, barge-in)
```

Built on [Pipecat](https://github.com/pipecat-ai/pipecat) with a FastAPI signaling server and a dependency-free JavaScript widget.

## Features

- **Streaming pipeline**: speech-to-text, LLM and text-to-speech all stream, so the agent starts speaking before it has finished thinking.
- **Natural turn-taking**: Silero VAD detects speech, and Pipecat's Smart Turn model decides when you have actually finished your turn.
- **Barge-in**: talk over the agent and it stops and listens.
- **Embeddable widget**: one `<script>` tag, no framework or build step.
- **Peer-to-peer WebRTC**: audio goes straight between the browser and the server, with no third-party media room.

## Run it

Needs Python 3.12+ and API keys for [Deepgram](https://deepgram.com), [OpenAI](https://platform.openai.com) and [Cartesia](https://cartesia.ai).

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add your keys
python server.py
```

Open http://localhost:7860 and click **Talk to agent**.

## Embed on your site

```html
<script src="https://your-server/widget.js" data-server="https://your-server"></script>
```

Browsers only allow microphone access on HTTPS (or localhost), so serve it over HTTPS in production.

## Customize

Set these in `.env`:

| Variable | Default |
| --- | --- |
| `SYSTEM_PROMPT` | A friendly, concise voice assistant |
| `OPENAI_MODEL` | `gpt-4.1-mini` |
| `CARTESIA_VOICE_ID` | A Cartesia stock voice |
| `PORT` | `7860` |

To swap providers, change the services in `bot.py`. Pipecat supports most STT, LLM and TTS vendors.

## Project layout

| File | What |
| --- | --- |
| `bot.py` | The voice pipeline |
| `server.py` | FastAPI server: WebRTC offer endpoint, demo page, widget |
| `static/widget.js` | Embeddable call button |
| `static/index.html` | Demo page |
| `test_app.py` | Smoke tests (`pytest`) |

## License

MIT
