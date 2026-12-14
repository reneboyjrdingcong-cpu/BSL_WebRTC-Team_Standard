// Bunker Net UI Controls
(() => {
  const micBtn = document.getElementById("mic-btn");
  const camBtn = document.getElementById("cam-btn");
  const themeBtn = document.getElementById("theme-btn");
  const getLocal = () => document.querySelector("#tile-local video") || document.getElementById("local");
  const getLocalTile = () => document.getElementById("tile-local") || document.getElementById("local-tile");
  const counter = document.getElementById("participant-count");
  const videosBox = document.getElementById("videos");

  // Microphone and camera icons
  const icons = {
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
    cam: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>'
  };

  function setButton(button, type, enabled) {
    const slash = enabled ? "" : '<path d="M2 2l20 20"/>';
    const label = type === "mic" ? "Mic" : "Cam";

    button.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:middle;margin-right:6px">' +
      icons[type] + slash + '</svg>' +
      label + (enabled ? " live" : " cut");

    button.classList.toggle("off", !enabled);
    button.setAttribute("aria-pressed", String(!enabled));
  }

  // Get active media tracks
  function getTracks(type) {
    const local = getLocal();
    const media = (local && local.srcObject) || (window.getLocalStream && window.getLocalStream());
    if (!media) return [];
    return media.getTracks().filter(track =>
      track.kind === type && track.readyState === "live"
    );
  }

  // Microphone mute and unmute
  micBtn.addEventListener("click", () => {
    const tracks = getTracks("audio");
    if (!tracks.length) return;
    const enabled = !tracks[0].enabled;
    tracks.forEach(track => { track.enabled = enabled; });
    updateUI();
  });

  // Camera on and off
  camBtn.addEventListener("click", () => {
    const tracks = getTracks("video");
    if (!tracks.length) return;
    const enabled = !tracks[0].enabled;
    tracks.forEach(track => { track.enabled = enabled; });
    updateUI();
  });

  // Extra feature: Doomsday and Daylight theme
  themeBtn.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-mode");
    themeBtn.textContent = light ? "Doomsday mode" : "Daylight mode";
    document.documentElement.style.background = light ? "#d9cdb8" : "#0b0908";
  });

  // Add corners, name tag, avatar and live marker to any tile
  // (works for tiles created later by webrtc.js, so Laurence needs no extra markup)
  function decorate(tile) {
    if (tile.dataset.decorated) return;
    tile.dataset.decorated = "1";
    let html = "";
    if (!tile.querySelector(".avatar")) html += '<div class="avatar"><span>?</span></div>';
    html += '<i class="corner c1"></i><i class="corner c2"></i><i class="corner c3"></i><i class="corner c4"></i>';
    html += '<div class="rec">Live</div>';
    if (!tile.querySelector(".name")) html += '<div class="name"></div>';
    if (tile.id === "tile-local" || tile.id === "local-tile") html += '<div class="muted-ic">Mic cut</div>';
    tile.insertAdjacentHTML("beforeend", html);
  }

  function refreshTiles() {
    const tiles = videosBox.querySelectorAll(".video-tile");
    tiles.forEach((tile, i) => {
      decorate(tile);
      const nameEl = tile.querySelector(".name");
      const isLocal = tile.id === "tile-local" || tile.id === "local-tile";
      // keep a custom name if webrtc.js set one via data-name
      nameEl.textContent = tile.dataset.name ||
        ("Survivor 0" + (i + 1) + (isLocal ? " (You)" : ""));
      const av = tile.querySelector(".avatar span");
      if (av) av.textContent = (nameEl.textContent.trim()[0] || "?").toUpperCase();
    });
    videosBox.dataset.count = tiles.length;
  }

  // Update media controls and local avatar
  function updateUI() {
    const audio = getTracks("audio");
    const video = getTracks("video");
    const micOn = audio.some(track => track.enabled);
    const camOn = video.some(track => track.enabled);

    micBtn.disabled = audio.length === 0;
    camBtn.disabled = video.length === 0;
    setButton(micBtn, "mic", micOn || audio.length === 0);
    setButton(camBtn, "cam", camOn || video.length === 0);

    const localTile = getLocalTile();
    if (localTile) {
      localTile.classList.toggle("camera-off", video.length > 0 && !camOn);
      localTile.classList.toggle("mic-off", audio.length > 0 && !micOn);
    }

    refreshTiles();

    // Temporary counter based on active video streams
    let count = 0;
    videosBox.querySelectorAll("video").forEach(element => {
      const media = element.srcObject;
      if (media && media.getTracks().some(track => track.readyState === "live")) count++;
    });
    counter.textContent = "Active Participants: " + count + " / 5";
  }

  // React instantly when tiles are added or removed, plus a safety refresh
  new MutationObserver(updateUI).observe(videosBox, { childList: true });
  updateUI();
  setInterval(updateUI, 500);
})();
