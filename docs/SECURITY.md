# Relay Security Model & Threat Assessment

## 1. What Relay Protects

- **Message contents (`messages.ciphertext`):** Encrypted in the browser using **AES-256-GCM** with a fresh random 12-byte IV per message and authenticated additional data (`AAD`) binding `conversation_id`, `sender_id`, `client_id`, and `key_version`. Plaintext never leaves the client.
- **Attachment payloads (`storage.objects` in `attachments`):** Encrypted client-side using **AES-256-GCM** before upload as `application/octet-stream` (size capped at 10 MiB plus encryption overhead). Original file types are checked client-side prior to encryption.
- **Conversation keys (`conversation_keys.wrapped_key`):** Each conversation version uses a random 256-bit AES-GCM key wrapped per active member via **ECDH (P-256)** + **HKDF-SHA256** whose `info` parameter unambiguously binds `conversation_id` and `key_version`.
- **Identity private keys (`user_keys.encrypted_private_key`):** Generated locally as an ECDH P-256 key pair. The PKCS8 private key is encrypted client-side using **PBKDF2-SHA256** (600,000 iterations, random 16-byte salt) over a user-chosen encryption passphrase that never leaves the browser and is never logged.
- **Unlocked device key storage:** Once set up or unlocked, the identity private key is stored in browser IndexedDB strictly as a **non-extractable `CryptoKey`** scoped per `user_id` and cleared on sign out.

---

## 2. Metadata Visible to the Server

Supabase (Auth, Postgres, Realtime, Storage) and Vercel necessarily observe operational metadata required to route messages, enforce Row Level Security, and apply rate limits:

- Account email addresses, user UUIDs, `profiles` handles (`username`), display names, bios, `last_seen_at`, and avatar paths
- Conversation types (`direct` / `group`), group titles/avatars, membership lists (`conversation_members`), roles, `joined_at` / `left_at`, read/delivery watermarks, and `current_key_version`
- Message timestamps (`created_at`, `edited_at`, `deleted_at`), `sender_id`, `conversation_id`, `client_id`, `kind`, `reply_to_id`, `key_version`, ciphertext length, reaction emoji (`message_reactions`), and attachment `size_bytes` / `mime_type` / `storage_path`
- `blocks`, `reports`, and `push_subscriptions` endpoints

---

## 3. Known Cryptographic Boundaries (Honest Limitations)

### No Per-Message Forward Secrecy

Relay uses **versioned conversation keys** rotated when a member leaves or is removed, when a member's identity key changes, or when an active member lacks an envelope for the current version. It does **not** implement a per-message Double Ratchet. Consequently:

- **Newly added members** receive only the new rotated key version and cannot decrypt messages sent under earlier key versions.
- However, if an active member's device (or passphrase + `user_keys` bundle) is compromised, an attacker who obtains the current or historical wrapped `conversation_keys` rows can decrypt messages encrypted under those accessible key versions.
- Because the server never holds the user's encryption passphrase, **a lost passphrase permanently forfeits access to past encrypted history**, requiring an explicit key reset.

### Trusting the Server for Public Keys Unless Verified Out-of-Band

The server stores and serves `user_public_keys`. A compromised or malicious server (or anyone with secret database access) could **substitute a contact's public key** in `user_public_keys` and re-wrap keys to intercept future messages unless users verify identities out-of-band.

To mitigate this:

- Relay computes a deterministic **Security Code** (SHA-256 over both canonically ordered user IDs and P-256 public keys) in **Security & Keys** settings.
- Relay records seen contact key fingerprints locally in IndexedDB and warns when a contact's public key changes. Users should compare security codes out-of-band before trusting a new or changed key.
