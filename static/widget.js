/*
 * Embeddable voice agent widget.
 *   <script src="https://your-server/widget.js" data-server="https://your-server"></script>
 * Adds a floating call button. Click to talk to the agent over WebRTC; click again to hang up.
 */
(() => {
  const script = document.currentScript;
  const server = (script && script.dataset.server) || location.origin;

  const style = document.createElement("style");
  style.textContent = `
    .va-btn{position:fixed;right:20px;bottom:20px;z-index:2147483647;display:flex;align-items:center;gap:8px;
      padding:12px 18px;border:0;border-radius:999px;font:600 14px system-ui,sans-serif;color:#fff;
      background:#111;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}
    .va-btn[data-state=connecting]{background:#555}
    .va-btn[data-state=live]{background:#c62828}
    .va-dot{width:10px;height:10px;border-radius:50%;background:#4caf50}
    .va-btn[data-state=live] .va-dot{animation:va-pulse 1s infinite}
    @keyframes va-pulse{50%{opacity:.3}}`;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.className = "va-btn";
  btn.setAttribute("aria-label", "Talk to the voice agent");
  btn.innerHTML = '<span class="va-dot"></span><span class="va-label">Talk to agent</span>';
  document.body.appendChild(btn);
  const label = btn.querySelector(".va-label");
  const audio = new Audio();
  audio.autoplay = true;

  let pc = null;
  let mic = null;

  const setState = (state, text) => {
    btn.dataset.state = state;
    label.textContent = text;
  };

  const waitForIce = (peer) =>
    new Promise((resolve) => {
      if (peer.iceGatheringState === "complete") return resolve();
      const done = () => peer.iceGatheringState === "complete" && resolve();
      peer.addEventListener("icegatheringstatechange", done);
      setTimeout(resolve, 2000); // send what we have if gathering stalls
    });

  async function start() {
    setState("connecting", "Connecting...");
    mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    // The server expects transceiver 0 = audio, 1 = video (unused here).
    pc.addTransceiver(mic.getAudioTracks()[0], { direction: "sendrecv" });
    pc.addTransceiver("video", { direction: "sendrecv" });
    pc.ontrack = (e) => {
      if (e.track.kind === "audio") audio.srcObject = new MediaStream([e.track]);
    };
    pc.onconnectionstatechange = () => {
      if (pc && pc.connectionState === "connected") setState("live", "Hang up");
      if (pc && ["failed", "closed", "disconnected"].includes(pc.connectionState)) stop();
    };

    await pc.setLocalDescription(await pc.createOffer());
    await waitForIce(pc);
    const res = await fetch(`${server}/api/offer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sdp: pc.localDescription.sdp, type: pc.localDescription.type }),
    });
    if (!res.ok) throw new Error(`offer failed: ${res.status}`);
    await pc.setRemoteDescription(await res.json());
  }

  function stop() {
    if (pc) pc.close();
    if (mic) mic.getTracks().forEach((t) => t.stop());
    pc = mic = null;
    audio.srcObject = null;
    setState("idle", "Talk to agent");
  }

  btn.addEventListener("click", () => {
    if (pc) return stop();
    start().catch((err) => {
      console.error("[voice-agent]", err);
      stop();
      setState("idle", "Couldn't connect. Retry");
    });
  });
})();
