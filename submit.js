document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("messageForm");
  const recordBtn = document.getElementById("recordBtn");
  const stopBtn = document.getElementById("stopBtn");
  const discardBtn = document.getElementById("discardBtn");
  const recordingStatus = document.getElementById("recordingStatus");
  const audioPreview = document.getElementById("audioPreview");
  const lastSeenEl = document.getElementById("lastSeen");
  const photoInput = document.getElementById("photoInput");
  const cameraInput = document.getElementById("cameraInput");
  const photoPreview = document.getElementById("photoPreview");
  const removePhotoBtn = document.getElementById("removePhotoBtn");

  if (!form) {
    console.error("Form not found!");
    return;
  }

  const MAX_RECORDING_MS = 60 * 1000; // 1 minute cap, keeps the DB payload sane
  const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024; // target ~1.5MB after compression
  const MAX_PHOTO_DIMENSION = 2048; // longest side, px

  let mediaRecorder = null;
  let audioChunks = [];
  let recordedBlob = null;
  let recordingTimeout = null;
  let sending = false;
  let previewUrl = null;
  let photoDataUrl = null; // already a Base64 data URL once compressed

  // Subscribe only after a sender account is authenticated.
  const seenRef = firebase.database().ref("lastSeen");
  const logout = document.getElementById("senderLogout");
  const seenCallback = snapshot => {
    const ts = snapshot.val();
    lastSeenEl.textContent = ts ? "He last saw your messages: " + new Date(ts).toLocaleString() : "He hasn't checked your messages yet.";
  };
  firebase.auth().onAuthStateChanged(user => {
    seenRef.off("value", seenCallback);
    logout.hidden = !user;
    lastSeenEl.textContent = "Sign in to see last activity.";
    if (user) seenRef.on("value", seenCallback, () => { lastSeenEl.textContent = "Last activity unavailable."; });
  });
  logout.addEventListener("click", () => firebase.auth().signOut().catch(err => alert(err.message)));

  // ----- Recording -----
  recordBtn.addEventListener("click", async function () {
    if (recordBtn.disabled) return;
    recordBtn.disabled = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      alert("Couldn't access your microphone: " + err.message);
      return;
    }

    audioChunks = [];
    recordedBlob = null;
    try {
      mediaRecorder = new MediaRecorder(stream);
    } catch (err) {
      stream.getTracks().forEach(track => track.stop());
      recordBtn.disabled = false;
      alert("Recording unavailable: " + err.message);
      return;
    }

    mediaRecorder.addEventListener("dataavailable", (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    });

    mediaRecorder.addEventListener("stop", () => {
      recordedBlob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(recordedBlob);
      audioPreview.src = previewUrl;
      clearTimeout(recordingTimeout);
      recordBtn.disabled = false;
      stopBtn.disabled = true;
      recordingStatus.textContent = "";
      audioPreview.style.display = "block";
      discardBtn.style.display = "inline-block";
      stream.getTracks().forEach((track) => track.stop());
    });

    mediaRecorder.start();
    recordBtn.disabled = true;
    stopBtn.disabled = false;
    recordingStatus.textContent = "Recording... (max 1 min)";

    recordingTimeout = setTimeout(() => {
      if (mediaRecorder.state !== "inactive") mediaRecorder.stop();
    }, MAX_RECORDING_MS);
  });

  stopBtn.addEventListener("click", function () {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    clearTimeout(recordingTimeout);
    recordBtn.disabled = false;
    stopBtn.disabled = true;
    recordingStatus.textContent = "";
  });

  discardBtn.addEventListener("click", function () {
    recordedBlob = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    audioPreview.removeAttribute("src");
    audioPreview.load();
    audioPreview.style.display = "none";
    discardBtn.style.display = "none";
  });

  // ----- Photo -----
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = err => { URL.revokeObjectURL(url); reject(err); };
      img.src = url;
    });
  }

  function compressImage(img) {
    let { width, height } = img;
    if (width > MAX_PHOTO_DIMENSION || height > MAX_PHOTO_DIMENSION) {
      if (width > height) {
        height = Math.round(height * (MAX_PHOTO_DIMENSION / width));
        width = MAX_PHOTO_DIMENSION;
      } else {
        width = Math.round(width * (MAX_PHOTO_DIMENSION / height));
        height = MAX_PHOTO_DIMENSION;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);

    // Step quality down until we're under the target size, or give up at a sane floor.
    let quality = 0.92;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);

    while (dataUrl.length * 0.75 > MAX_PHOTO_BYTES && quality > 0.4) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    return dataUrl;
  }

  async function handlePhotoFile(file) {
    if (!file) return;

    try {
      const img = await loadImage(file);
      photoDataUrl = compressImage(img);
      if (photoDataUrl.length >= 2800000) throw new Error("Photo too large after compression.");
      photoPreview.src = photoDataUrl;
      photoPreview.style.display = "block";
      removePhotoBtn.style.display = "inline-block";
    } catch (err) {
      alert("Couldn't process that photo: " + err.message);
      removePhotoBtn.click();
    }
  }

  photoInput.addEventListener("change", function () {
    handlePhotoFile(photoInput.files[0]);
  });

  cameraInput.addEventListener("change", function () {
    handlePhotoFile(cameraInput.files[0]);
  });

  removePhotoBtn.addEventListener("click", function () {
    photoDataUrl = null;
    photoPreview.src = "";
    photoPreview.style.display = "none";
    removePhotoBtn.style.display = "none";
    photoInput.value = "";
    cameraInput.value = "";
  });

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result); // includes data: prefix
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // ----- Submit -----
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (sending) return;
    if (mediaRecorder && mediaRecorder.state !== "inactive") { alert("Stop recording before sending."); return; }

    const message = document.getElementById("message").value.trim();

    if (message === "" && !recordedBlob && !photoDataUrl) {
      alert("Please type something, record a voice message, or add a photo.");
      return;
    }

    if (message.length >= 5000) { alert("Message is too long."); return; }
    sending = true;
    const sendBtn = form.querySelector('button[type="submit"]');
    sendBtn.disabled = true;
    try {
      const user = await ensureSenderSession();
      const payload = {
        timestamp: firebase.database.ServerValue.TIMESTAMP,
        senderUid: user.uid
      };
      if (message) payload.message = message;
      if (recordedBlob) {
        if (recordedBlob.size > 2 * 1024 * 1024) throw new Error("Recording too large.");
        payload.audio = await blobToBase64(recordedBlob);
        payload.audioType = recordedBlob.type;
      }
      if (photoDataUrl) payload.photo = photoDataUrl;
      await firebase.database().ref("messages").push(payload);
      alert("Message sent successfully 💌");
      form.reset();
      discardBtn.click();
      removePhotoBtn.click();
    } catch (err) {
      alert("Could not send: " + err.message);
    } finally {
      sending = false;
      sendBtn.disabled = false;
    }
  });
});