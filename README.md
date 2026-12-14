# BSL WebRTC – Team Standard

Multi-Participant WebRTC and WebSocket Video Calling Application
using Bonezegei Scripting Language (BSL) v1.3.4.

## 1. Project Overview and Group Members

### 1.1 Project Overview

This project aims to develop a multi-participant video calling
application using Bonezegei Scripting Language (BSL) v1.3.4,
WebRTC, and WebSocket technology. The application is designed
to support up to five simultaneous participants without
requiring user registration or authentication.

The project extends the original BSL_WebRTC starter repository
by improving WebSocket signaling, implementing multi-peer
WebRTC connections, enhancing security configuration, and
redesigning the user interface.

### 1.2 Group Members and Contributions

| Member | GitHub Username | Assigned Contribution |
|---|---|---|
| Rene | reneboyjrdingcong-cpu | Repository management and backend WebSocket signaling |
| Laurence | johnlaurencet06 | Frontend multi-peer WebRTC implementation |
| Andam | lujain-andam | UI/UX redesign and media controls |
| Mayann | icmatM | Security configuration, setup documentation, and terminal logs |
| Abby | maria-abygail| Application screenshots, documentation, and video demonstration |

### 1.3 Technologies Used

- Bonezegei Scripting Language (BSL) v1.3.4
- WebRTC
- WebSocket
- HTML
- CSS
- JavaScript
- OpenSSL
- Git and GitHub

## 2. Setup and Installation Guide

### 2.1 Prerequisites

Ensure that the following tools are installed:

- Bonezegei Scripting Language v1.3.4
- Git
- OpenSSL
- A modern web browser with WebRTC support

### 2.2 Install and Verify BSL

Uninstall any previous version of Bonezegei Scripting Language.
Install BSL v1.3.4 through the Microsoft Store.

Verify the installed version using:

```powershell
bonezegei --version
```

### 2.3 Clone the Repository

Open a terminal and execute the following commands:

```bash
git clone https://github.com/reneboyjrdingcong-cpu/BSL_WebRTC-Team_Standard.git
cd BSL_WebRTC-Team_Standard
```

### 2.4 Security Configuration

The `.gitignore` file is configured to exclude local SSL/TLS
certificates, private keys, and unnecessary system files.

```gitignore
# Local SSL/TLS certificates and private keys
cert/
*.pem
*.key

# OS and editor artifacts
.DS_Store
Thumbs.db
.vscode/
```

Previously tracked SSL certificate and private key files
were removed from the main branch. New certificates and
private keys must be generated locally and must not be
committed to the repository.

Previously exposed private keys must not be reused,
as deleted files may remain accessible in Git history.

### 2.5 Generate Local SSL/TLS Certificates

Create the certificate directory if it does not already exist.

```powershell
New-Item -ItemType Directory -Force -Path cert
```

Generate a self-signed SSL certificate and private key using
OpenSSL.

```bash
openssl req -x509 -newkey rsa:4096 -keyout cert/key.pem -out cert/cert.pem -sha256 -days 365 -nodes -subj "/CN=localhost"
```

If OpenSSL is not available in the Windows PATH, use the
OpenSSL executable included with Git for Windows:

```powershell
& "C:\Program Files\Git\usr\bin\openssl.exe" req -x509 -newkey rsa:4096 -keyout cert/key.pem -out cert/cert.pem -sha256 -days 365 -nodes -subj "/CN=localhost"
```

### 2.6 Install Project Dependencies

From the project root directory, execute:

```bash
bzg install
```

This command installs the required HTTP package specified
in the `package.json` file.

### 2.7 Start the Application

Run the application using:

```bash
bzg run
```

Once the server starts successfully, open the following
address in a web browser:

https://localhost

For local development, the browser may display a security
warning because the application uses a self-signed
certificate. Verify that the address is localhost and
proceed if the certificate belongs to your local server.

Allow camera and microphone permissions when prompted.

For testing across multiple devices, participants must
access the same reachable server rather than their own
localhost address.

## 3. WebRTC and WebSocket Implementation and UI Redesign

### 3.1 WebSocket Signaling (`app.bzg`)

```text
    if (peers.size >= MAX_PEERS) {
        server.send(clientId, "full");
        return;
    }

    var existingPeers = [];
    for (var i = 0; i < peers.size; i = i + 1) {
        existingPeers[existingPeers.size] = peers[i];
    }

    server.send(clientId, stringifyJSON({
        "type": "welcome",
        "peerId": clientId,
        "peers": existingPeers,
        "maxPeers": MAX_PEERS
    }));
```

When a client connects to `/signal`, `app.bzg` checks whether active connections have reached `MAX_PEERS` (5) and rejects extra clients with `"full"`. Otherwise, it snapshots the current `peers` list, sends a `welcome` message containing the newcomer's assigned `peerId` and existing peers, and notifies active peers of the new arrival (`peer-joined`) before adding the client to `peers`.

### 3.2 WebRTC Mesh (`public/webrtc.js`)

```javascript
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
```

`createPeer` sets up a dedicated `RTCPeerConnection` for each remote participant in the mesh and stores it in `peers` alongside an `iceQueues` buffer. It attaches local audio/video tracks to the connection, forwards discovered ICE candidates to the target peer over WebSockets, and creates or updates that peer's video tile when remote media tracks arrive (`ontrack`).

### 3.3 UI Redesign and Media Controls 

```javascript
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
```

UI implementation pairs a responsive flex video grid and light/dark theme styling in `public/style.css` with interactive media and theme controls in `public/ui.js`. This snippet toggles the `enabled` state of live audio tracks when the microphone button is clicked and calls `updateUI()` to refresh the button state, camera-off avatar, and participant counter.

## 4. Terminal Output Logs

The following terminal outputs were collected during
the installation and execution of the application.

### 4.1 BSL Version Verification

```text
> bonezegei --version
Bonezegei Script Interpreter v1.3.4
Author: Jofel A. Batutay (Bonezegei)
Build Version: v1.3.4a (New Repo)
Platform: Windows
```

The output confirms that the required BSL version 1.3.4
is installed.

### 4.2 Dependency Installation

```text
> bzg install
Reading dependencies from package.json...
  Installed   'http' for arch=x86
```

The output confirms that the required HTTP package was
successfully installed.

### 4.3 Server Execution

```text
> bzg run
Running 1 script(s) concurrently...
[bzg run] Starting 'start': bonezegei app.bzg
WebRTC server listening on https://localhost (max 5 participants)
```

The output confirms that the WebRTC server was successfully
started with a configured maximum capacity of five
participants.

## 5. Application Screenshots

## 5. Multi-Peer Testing and Live Call Verification

### 5.1 Test Environment and Participants
* **Date:** December 14, 2026
* **Signaling & Server:** `app.bzg` running over HTTPS/WSS (`cert/cert.pem`, `cert/key.pem`) with `MAX_PEERS = 5`
* **Participants (5/5):** Rene, Laurence, Andam, Mayann, and Abby

### 5.2 Verification Scenarios and Results

| Test Case | Expected Behavior | Observed Result | Status |
| :--- | :--- | :--- | :---: |
| **5-Member Mesh Connection** | All 5 clients connect via `/signal`, establish peer-to-peer WebRTC audio/video streams, and display `Active Participants: 5 / 5`. | All 5 video tiles rendered simultaneously with live audio/video and accurate counter state. | Pass |
| **Microphone Mute Toggle** | Clicking the microphone button disables local audio tracks and updates the control button to `Mic Off`. | Audio muted immediately and the button updated to its red `Mic Off` state. | Pass |
| **Camera Off Avatar Fallback** | Clicking the camera button disables local video tracks, updates the button to `Camera Off`, and displays the initials avatar. | Local video stream paused cleanly and the tile switched to the fallback avatar view. | Pass |
| **Participant Disconnect / Room Limit** | Leaving the call triggers `peer-left`, removes the participant's tile, and decrements the counter (or rejects a 6th peer with `Room Full (5/5)`). | Peer cleanup executed cleanly without disrupting remaining active connections. | Pass |

### 5.3 Live Call Screenshots

#### 1. Full 5-Member Mesh Call (`5 / 5`)
![5-Member Live Call](live_5participants.png)
All five team members connected in the responsive flex grid with live video feeds and the participant counter confirming `Active Participants: 5 / 5`.

#### 2. Microphone Muted State
![Muted Microphone](mic_out.png)
Verification of the `ui.js` audio track toggle switching the microphone control to `Mic Off` during an active session.

#### 3. Camera-Off Avatar State
![Camera-Off Avatar](camera_out.png)
Verification of the `ui.js` video track toggle switching the control to `Camera Off` and displaying the `.camera-off` avatar fallback.

#### 4. Participant Disconnect / Room Capacity Verification
![Participant Disconnect or Room Full](peer-left.png)
Verification of clean peer teardown and participant counter update upon disconnect (or `Room Full (5/5)` enforcement).

## Acknowledgment

This project is based on the official BSL_WebRTC starter
repository provided by the instructor.

- Starter Repository: https://github.com/msuiit-ph/BSL_WebRTC
- BSL Repository: https://github.com/bonezegei/Bonezegei_Scripting_Language
