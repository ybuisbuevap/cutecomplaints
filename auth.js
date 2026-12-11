// Sender sessions are backed by Firebase Authentication, not reusable hashes.
async function ensureSenderSession() {
  await senderAuthReady;
  let user = firebase.auth().currentUser;
  if (!user) {
    const email = prompt("Enter your sender email:");
    if (!email) throw new Error("Login required.");
    const password = prompt("Enter your sender password:");
    if (!password) throw new Error("Login required.");
    user = (await firebase.auth().signInWithEmailAndPassword(email.trim(), password)).user;
  }
  const role = await firebase.database().ref("roles/" + user.uid).once("value");
  if (role.val() !== "sender") {
    await firebase.auth().signOut();
    throw new Error("This account is not authorized to send messages.");
  }
  return user;
}
const senderAuthReady = new Promise(resolve => {
  const unsubscribe = firebase.auth().onAuthStateChanged(() => {
    unsubscribe();
    resolve();
  });
});
// Remove the obsolete reusable credential from this browser.
localStorage.removeItem("cc_sender_hash");
