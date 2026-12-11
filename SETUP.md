# Secure setup and migration

This version replaces the old sender passphrase/hash with Firebase Email/Password accounts and server-enforced roles. The old hash must never be reused.

1. Back up your Realtime Database using the Firebase console. Do not delete existing messages.
2. In Firebase Authentication, enable Email/Password. Create exactly two accounts (sender and receiver), or reuse your existing receiver account. Use distinct strong passwords. Copy their UIDs from Authentication > Users.
3. In Realtime Database > Data, create a top-level `roles` object with the sender UID as a key and string value `sender`, and the receiver UID as a key and string value `receiver`. These are admin-only assignments, not client-writable.
4. Publish the complete `firebase-rules.json` in Realtime Database > Rules. Verify with the rules simulator that unauthenticated and unassigned accounts cannot read/write messages or lastSeen. The sender may create messages only; the receiver may read/delete them and update lastSeen. Publishing these rules disables the old passphrase sender immediately.
5. Deploy the updated branch/static files to your HTTPS host. If using Vercel, the framework preset is Other; no build command is required. Add the actual hosting domain to Firebase Authentication authorized domains if required.
6. On the sender page, first send prompts for email/password; the browser remembers the Firebase session. On view.html use the receiver account. Test sending text, a photo and audio, reading, deleting, logout, and lastSeen.
7. Remove the obsolete sender passphrase from any notes, rotate it anywhere else it was reused, and consider making the repository private. The previous hash remains in Git history, but the new rules do not accept it. Firebase web API keys identify the project and are not database passwords; use appropriate API restrictions.

Existing messages remain readable by the receiver, including old records containing senderHash. After backing up, you can remove those obsolete fields through the Firebase console; new messages never store a hash. Media remains Base64 in Realtime Database to avoid a storage migration; this is not end-to-end encryption. No automatic cleanup or quota guarantee is provided.

Do not merge or deploy until you are ready to configure the two roles and publish the rules. If the old rules are currently live, restrict them immediately in the Firebase console; changing this repository does not change deployed rules.
