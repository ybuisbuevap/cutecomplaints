// Public account identifier, not a secret. Create this account in Firebase.
const SENDER_EMAIL = 'sender@cutecomplaints.example';
const senderAuthReady = new Promise(resolve => {
  const unsubscribe = firebase.auth().onAuthStateChanged(() => {
    unsubscribe();
    resolve();
  });
});
try { localStorage.removeItem('cc_sender_hash'); } catch (_) {}

function askPassphrase() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'width:min(88vw,360px);border:1px solid #fff9;border-radius:20px;padding:24px;background:#fff5ef;color:#58363e;box-shadow:0 12px 50px #58363e35;font:16px system-ui';
    const form = document.createElement('form');
    form.method = 'dialog';
    const label = document.createElement('label');
    label.textContent = 'Enter your passphrase ♡';
    const input = document.createElement('input');
    input.type = 'password'; input.required = true; input.autocomplete = 'current-password';
    input.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:16px 0;padding:12px;border:0;outline:none;box-shadow:none;border-radius:10px;background:white;font:inherit;color:#58363e';
    label.append(input); form.append(label);
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;justify-content:flex-end;gap:12px';
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel';
    const enter = document.createElement('button'); enter.type = 'submit'; enter.textContent = 'Continue';
    for (const button of [cancel,enter]) button.style.cssText = 'padding:10px 14px;border:0;border-radius:10px;font:inherit;cursor:pointer;background:#b46178;color:white';
    cancel.style.background = '#e5cbd0'; cancel.style.color = '#58363e';
    actions.append(cancel,enter); form.append(actions); dialog.append(form); document.body.append(dialog);
    let result = null;
    cancel.addEventListener('click', () => dialog.close());
    form.addEventListener('submit', event => { event.preventDefault(); result = input.value; dialog.close(); });
    dialog.addEventListener('close', () => { input.value = ''; dialog.remove(); resolve(result); }, {once:true});
    dialog.showModal(); input.focus();
  });
}

async function ensureSenderSession() {
  await senderAuthReady;
  const auth = firebase.auth();
  let user = auth.currentUser;
  if (user) {
    const role = await firebase.database().ref('roles/' + user.uid).once('value');
    if (role.val() === 'sender') return user;
    await auth.signOut();
  }
  const password = await askPassphrase();
  if (!password) throw new Error('Passphrase required.');
  try {
    user = (await auth.signInWithEmailAndPassword(SENDER_EMAIL, password)).user;
  } catch (error) {
    if (error.code === 'auth/too-many-requests') throw new Error('Too many attempts. Please try again later.');
    throw new Error('Could not sign in. Check your passphrase and internet connection.');
  }
  const role = await firebase.database().ref('roles/' + user.uid).once('value');
  if (role.val() !== 'sender') {
    await auth.signOut();
    throw new Error('Sender access has not been configured.');
  }
  return user;
}
