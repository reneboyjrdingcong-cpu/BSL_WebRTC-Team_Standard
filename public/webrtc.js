const MAX_PEERS = 5;
const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

const peers = {};
const iceQueues = {};

let ws = null;
let myId = null;
let localStream = null;
let roomFull = false;

const joinBtn = document.getElementById("join");
const leaveBtn = document.getElementById("leave");
const statusEl = document.getElementById("status");
const videosEl = document.getElementById("videos");
let countEl = document.getElementById("participant-count");

if (!countEl) {
  countEl = document.createElement("div");
  countEl.id = "participant-count";
  statusEl.insertAdjacentElement("afterend", countEl);
}

window.getLocalStream = () => localStream;

function setStatus(text) {
  statusEl.textContent = text;
}

function updateCounter() {
  const n = videosEl.querySelectorAll(".video-tile").length;
  countEl.textContent = `Active Participants: ${n} / ${MAX_PEERS}`;
}

function send(msg) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

const labels = {};
let memberCount = 1;
function labelFor(id) {
  if (!labels[id]) labels[id] = `Member ${++memberCount}`;
  return labels[id];
}

function getOrCreateTile(id, label) {
  let tile = document.getElementById(`tile-${id}`);
  if (!tile) {
    tile = document.createElement("div");
    tile.className = "video-tile";
    tile.id = `tile-${id}`;

    const video = document.createElement("video");
    video.autoplay = true;
    video.playsInline = true;
    if (id === "local") video.muted = true;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = label.charAt(0).toUpperCase();

    const name = document.createElement("span");
    name.className = "tile-label";
    name.textContent = label;

    tile.append(video, avatar, name);
    videosEl.appendChild(tile);
    updateCounter();
  }
  return tile;
}

function removeTile(id) {
  const tile = document.getElementById(`tile-${id}`);
  if (tile) tile.remove();
  updateCounter();
}

function createPeer(remoteId) {
  const pc = new RTCPeerConnection(rtcConfig);
  peers[remoteId] = pc;
  iceQueues[remoteId] = [];

  localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));

  pc.onicecandidate = (e) => {
    if (e.candidate) {
      send({ type: "candidate", from: myId, to: remoteId, candidate: e.candidate });
    }
  };

  pc.ontrack = (e) => {
    const tile = getOrCreateTile(remoteId, labelFor(remoteId));
    const video = tile.querySelector("video");
    if (video.srcObject !== e.streams[0]) video.srcObject = e.streams[0];
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") closePeer(remoteId);
  };

  return pc;
}

function closePeer(remoteId) {
  if (peers[remoteId]) {
    peers[remoteId].close();
    delete peers[remoteId];
  }
  delete iceQueues[remoteId];
  removeTile(remoteId);
}

async function flushIce(remoteId) {
  const pc = peers[remoteId];
  const queue = iceQueues[remoteId] || [];
  while (pc && queue.length) {
    try {
      await pc.addIceCandidate(queue.shift());
    } catch (err) {
      console.warn("addIceCandidate failed", err);
    }
  }
}

async function onWelcome(msg) {
  myId = msg.peerId;
  setStatus("Connected");

  for (const remoteId of msg.peers || []) {
    const pc = createPeer(remoteId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    send({ type: "offer", from: myId, to: remoteId, sdp: pc.localDescription });
  }
}

async function onOffer(msg) {
  const from = msg.from;
  const pc = peers[from] || createPeer(from);
  await pc.setRemoteDescription(msg.sdp);
  await flushIce(from);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  send({ type: "answer", from: myId, to: from, sdp: pc.localDescription });
}

async function onAnswer(msg) {
  const pc = peers[msg.from];
  if (!pc) return;
  await pc.setRemoteDescription(msg.sdp);
  await flushIce(msg.from);
}

async function onCandidate(msg) {
  const pc = peers[msg.from];
  if (pc && pc.remoteDescription) {
    try {
      await pc.addIceCandidate(msg.candidate);
    } catch (err) {
      console.warn("addIceCandidate failed", err);
    }
  } else {
    (iceQueues[msg.from] ||= []).push(msg.candidate);
  }
}

function onFull() {
  roomFull = true;
  setStatus("Room Full (5/5)");
  leaveCall(true);
}

let msgQueue = Promise.resolve();

async function handleMessage(raw) {
  if (raw === "full") {
    onFull();
    return;
  }
  if (raw === "invalid-path") {
    leaveCall(false, "Invalid signaling endpoint.");
    return;
  }

  let msg;
  try {
    msg = JSON.parse(raw);
  } catch (err) {
    console.warn("Ignored non-JSON signaling message:", raw);
    return;
  }

  if (msg.type === "welcome") {
    await onWelcome(msg);
  } else if (msg.type === "peer-joined") {
    setStatus("Participant joined. Connecting...");
  } else if (msg.type === "offer") {
    await onOffer(msg);
  } else if (msg.type === "answer") {
    await onAnswer(msg);
  } else if (msg.type === "candidate") {
    await onCandidate(msg);
  } else if (msg.type === "peer-left") {
    closePeer(msg.peerId);
    delete labels[msg.peerId];
    setStatus("A participant left the call.");
  }
}

async function joinCall() {
  roomFull = false;
  joinBtn.disabled = true;
  setStatus("Requesting camera and microphone...");

  try {
    localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    const localTile = getOrCreateTile("local", "You");
    localTile.querySelector("video").srcObject = localStream;

    const wsProtocol = location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${wsProtocol}//${location.host}/signal`);

    ws.onopen = () => {
      leaveBtn.disabled = false;
      setStatus("Connected to signaling server...");
    };

    ws.onmessage = (event) => {
      msgQueue = msgQueue
        .then(() => handleMessage(event.data))
        .catch((err) => {
          console.error("Signaling error:", err);
        });
    };

    ws.onerror = () => {
      setStatus("Could not connect to the signaling server.");
    };

    ws.onclose = () => {
      if (!roomFull) {
        leaveCall(false, "Disconnected from signaling server.");
      }
    };
  } catch (err) {
    console.error("Failed to join call:", err);
    leaveCall(false, "Could not access camera or microphone.");
  }
}

function leaveCall(keepStatus = false, statusText = "You left the call.") {
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = null;
  }

  Object.keys(peers).forEach((id) => closePeer(id));
  Object.keys(labels).forEach((id) => delete labels[id]);
  memberCount = 1;
  myId = null;

  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
    localStream = null;
  }

  removeTile("local");
  joinBtn.disabled = false;
  leaveBtn.disabled = true;

  if (!keepStatus) {
    setStatus(statusText);
  }
}

joinBtn.addEventListener("click", joinCall);
leaveBtn.addEventListener("click", () => leaveCall(false, "You left the call."));
window.addEventListener("beforeunload", () => leaveCall(true));
updateCounter();