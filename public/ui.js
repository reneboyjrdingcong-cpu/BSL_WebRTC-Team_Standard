
// ConnectMeet UI Controls
(() => {
  const micBtn = document.getElementById("mic-btn");
  const camBtn = document.getElementById("cam-btn");
  const themeBtn = document.getElementById("theme-btn");
  const local = document.getElementById("local");
  const localTile = document.getElementById("local-tile");
  const counter = document.getElementById("participant-count");

  // Microphone and camera icons
  const icons = {
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
    cam: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>'
  };

  function setButton(button, type, enabled) {
    const slash = enabled
      ? ""
      : '<path d="M2 2l20 20"/>';

    const label = type === "mic" ? "Mic" : "Camera";

    button.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:middle;margin-right:6px">' +
      icons[type] + slash + '</svg>' +
      label + (enabled ? " On" : " Off");

    button.classList.toggle("off", !enabled);
    button.setAttribute("aria-pressed", String(!enabled));
  }

  // Get active media tracks
  function getTracks(type) {
    const media = local.srcObject;

    if (!media) return [];

    return media.getTracks().filter(track =>
      track.kind === type &&
      track.readyState === "live"
    );
  }

  // Microphone mute and unmute
  micBtn.addEventListener("click", () => {
    const tracks = getTracks("audio");

    if (!tracks.length) return;

    const enabled = !tracks[0].enabled;

    tracks.forEach(track => {
      track.enabled = enabled;
    });

    updateUI();
  });

  // Camera on and off
  camBtn.addEventListener("click", () => {
    const tracks = getTracks("video");

    if (!tracks.length) return;

    const enabled = !tracks[0].enabled;

    tracks.forEach(track => {
      track.enabled = enabled;
    });

    updateUI();
  });

  // Extra feature: Dark and Light mode
  themeBtn.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-mode");

    themeBtn.textContent = light
      ? "Dark Mode"
      : "Light Mode";

    document.documentElement.style.background =
      light ? "#f1f5f9" : "#0f172a";
  });

  // Update media controls and local avatar
  function updateUI() {
    const audio = getTracks("audio");
    const video = getTracks("video");

    const micOn = audio.some(track => track.enabled);
    const camOn = video.some(track => track.enabled);

    micBtn.disabled = audio.length === 0;
    camBtn.disabled = video.length === 0;

    setButton(micBtn, "mic", micOn);
    setButton(camBtn, "cam", camOn);

    localTile.classList.toggle("camera-off", !camOn);

    // Temporary counter based on active video streams
    const videos = document.querySelectorAll("#videos video");

    let count = 0;

    videos.forEach(element => {
      const media = element.srcObject;

      if (media && media.getTracks().some(track =>
        track.readyState === "live"
      )) {
        count++;
      }
    });

    counter.textContent =
      `Active Participants: ${count} / 5`;
  }

  // Refresh the UI automatically
  updateUI();
  setInterval(updateUI, 500);
})();
