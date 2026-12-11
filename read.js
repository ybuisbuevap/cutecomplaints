document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const list = $("messageList"), login = $("loginBox"), error = $("loginError");
  const mark = $("markSeenBtn"), logout = $("logoutBtn"), older = $("olderBtn");
  const auth = firebase.auth(), db = firebase.database();
  let query = null, limit = 50, generation = 0, authorized = false;
  function stop() { if (query) query.off(); query = null; list.replaceChildren(); }
  function fail(err) { error.textContent = err.message; }
  function seen() {
    if (authorized) db.ref("lastSeen").set(firebase.database.ServerValue.TIMESTAMP).catch(fail);
  }
  auth.onAuthStateChanged(async user => {
    const current = ++generation;
    authorized = false; stop();
    login.style.display = "block"; list.style.display = "none";
    mark.style.display = "none"; logout.hidden = true; older.hidden = true;
    if (!user) return;
    try {
      const role = await db.ref("roles/" + user.uid).once("value");
      if (current !== generation) return;
      if (role.val() !== "receiver") { await auth.signOut(); throw new Error("Receiver account required."); }
      authorized = true; limit = 50; error.textContent = "";
      login.style.display = "none"; list.style.display = "block";
      mark.style.display = "block"; logout.hidden = false;
      listen(); seen();
    } catch (err) { fail(err); }
  });
  $("loginBtn").addEventListener("click", async () => {
    const btn = $("loginBtn"); btn.disabled = true; error.textContent = "";
    try { await auth.signInWithEmailAndPassword($("loginEmail").value.trim(), $("loginPassword").value); }
    catch (err) { fail(err); }
    finally { btn.disabled = false; $("loginPassword").value = ""; }
  });
  logout.addEventListener("click", () => auth.signOut().catch(fail));
  mark.addEventListener("click", seen);
  older.addEventListener("click", () => { limit += 50; listen(); });
  function render(data, key) {
    const li = document.createElement("li");
    if (typeof data.message === "string") {
      const div = document.createElement("div"); div.className = "message-text"; div.textContent = data.message; li.append(div);
    }
    if (typeof data.photo === "string" && /^data:image\/(jpeg|png|webp|gif);base64,/i.test(data.photo)) {
      const img = document.createElement("img"); img.className = "message-photo"; img.src = data.photo; img.alt = "Message photo";
      img.addEventListener("click", () => {
        const overlay = document.createElement("div"); overlay.className = "lightbox-overlay";
        const enlarged = document.createElement("img"); enlarged.src = img.src; enlarged.alt = img.alt;
        overlay.append(enlarged); overlay.addEventListener("click", () => overlay.remove()); document.body.append(overlay);
      }); li.append(img);
    }
    if (typeof data.audio === "string" && /^data:audio\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(data.audio)) {
      const audio = document.createElement("audio"); audio.controls = true; audio.preload = "none"; audio.src = data.audio; li.append(audio);
    }
    const date = document.createElement("span"); date.className = "timestamp"; date.textContent = new Date(data.timestamp).toLocaleString(); li.append(date);
    const del = document.createElement("button"); del.className = "delete-btn"; del.textContent = "×"; del.setAttribute("aria-label","Delete message");
    del.addEventListener("click", async () => {
      if (!confirm("Delete this message?")) return;
      try { await db.ref("messages").child(key).remove(); } catch (err) { alert(err.message); }
    }); li.append(del); return li;
  }
  function listen() {
    stop();
    query = db.ref("messages").orderByChild("timestamp").limitToLast(limit);
    query.on("value", snapshot => {
      if (!authorized) return;
      const rows = []; snapshot.forEach(child => { rows.push(render(child.val(), child.key)); });
      list.replaceChildren(...rows.reverse()); older.hidden = rows.length < limit;
    }, err => { list.textContent = "Could not load messages: " + err.message; });
  }
});