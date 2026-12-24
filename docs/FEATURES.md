# Relay Features & Architecture

## Feature Inventory

### Authentication & Route Protection

- **Email/password sign up, sign in, and password reset:** Validates inputs with Zod and calls Supabase Auth from `src/features/auth/components/AuthForm.tsx`, `src/features/auth/components/AuthScreen.tsx`, and `src/features/auth/api/authApi.ts`.
- **Password recovery completion:** Handles password reset links at `/auth/update-password` via `src/features/auth/components/UpdatePasswordPage.tsx`.
- **Session persistence & protected routing:** Synchronizes auth and profile state across routes using `src/features/auth/hooks/useAuth.ts` and `src/features/auth/components/RouteGuards.tsx`.

### Onboarding, Profile & Settings

- **Profile onboarding:** Captures username, display name, and optional cropped avatar after sign-up in `src/features/profile/components/OnboardingPage.tsx` and `src/features/profile/api/profileApi.ts`.
- **Live username availability check:** Queries `profiles` using the lowercase prefix index via `src/features/profile/hooks/useUsernameAvailability.ts` and `src/features/profile/components/UsernameField.tsx`.
- **Client-side avatar crop & compression:** Crops square avatars on an HTML canvas and strips EXIF metadata before uploading to the `avatars` bucket (`src/features/profile/lib/cropImage.ts`, `src/features/profile/components/AvatarCropDialog.tsx`).
- **Profile, account, and privacy settings:** Provides profile editing, account password changes, session sign-out, light/dark theme switching, and chat password management in `src/features/profile/components/ProfileSettingsPage.tsx`, `src/features/profile/components/AccountSettingsPage.tsx`, and `src/features/crypto/components/PrivacySettingsPage.tsx`.

### End-to-End Encryption & Key Management

- **Device identity key generation & wrap:** Generates an ECDH P-256 identity key pair and encrypts the private key using AES-256-GCM derived from a user's chat password via PBKDF2-SHA256 (600,000 iterations) in `src/lib/crypto/identity.ts`.
- **Non-extractable local key cache:** Persists the unwrapped private `CryptoKey` as non-extractable in IndexedDB scoped per user ID and clears it on sign-out or lock (`src/lib/crypto/keyStore.ts`).
- **Per-conversation key wrapping & message AEAD:** Wraps per-version random AES-256-GCM room keys using ECDH + HKDF bound to conversation ID and key version (`src/lib/crypto/conversationKey.ts`), and encrypts each message with a fresh 12-byte IV and unambiguous binary AAD (`src/lib/crypto/messageCrypto.ts`).
- **Chat password unlock & reset flow:** Prompts for chat password creation or second-device unlock only when needed (`src/features/crypto/components/ChatPasswordDialog.tsx`), with a confirmed destructive key reset flow in `src/features/crypto/components/ResetKeysDialog.tsx`.
- **Contact security codes & key-change verification:** Computes and displays 60-digit safety codes from both peers' public keys (`src/lib/crypto/securityCode.ts`) inside contact details (`src/features/chat/components/ContactSecurityCode.tsx`).

### Direct & Group Messaging

- **People search & conversation creation:** Searches users by prefix and opens atomic direct chats (`get_or_create_direct`) or multi-member groups (`create_group`) via `src/features/chat/components/NewChatDialog.tsx` and `src/features/chat/components/CreateGroupForm.tsx`.
- **Chat list & inbox realtime:** Lists active/archived threads with decrypted previews, timestamps, unread counts, pinning, muting, and archiving (`src/features/chat/components/ChatSidebar.tsx`, `src/features/chat/components/ChatListRow.tsx`, `src/features/chat/hooks/useInboxRealtime.ts`).
- **Virtualized message thread & history pagination:** Renders grouped bubbles, date separators, keyset pagination, unread scroll-to-latest pill, and live-only entrance animations (`src/features/chat/components/MessageList.tsx`, `src/features/chat/components/ChatThreadBody.tsx`).
- **Auto-growing composer, drafts & gestures:** Preserves per-chat drafts, `@mention` member autocomplete, emoji picker, swipe-to-reply, right-click/long-press context menu, replies, and emoji reactions (`src/features/chat/components/MessageComposer.tsx`, `src/features/chat/components/BubbleReactions.tsx`, `src/features/chat/components/MessageContextMenu.tsx`).
- **Optimistic send, offline retry, edit & delete:** Sends optimistically with failed-send retry, enforces a 15-minute text edit window via DB constraints (`src/features/chat/api/messageMutationsApi.ts`), and supports forwarding and delete-for-everyone (clearing ciphertext and storage attachments).
- **Group administration & automatic key rotation:** Supports group name/photo updates, owner/admin promotion, member add/remove, ownership transfer, encrypted system activity events, presence-coordinated rotation when members set a chat password (`group_needs_key_rotation`), and optimistic-locked rotation on removal/leave (`src/features/chat/components/GroupDetailsContent.tsx`, `src/features/chat/hooks/useGroupKeySync.ts`).

### Encrypted Media & Voice Notes

- **Client-side encrypted image & file attachments:** Compresses images, encrypts any file with a per-file AES-256-GCM key embedded inside the encrypted message payload, and uploads ciphertext (`application/octet-stream`, 10 MiB client limit) with progress ring, cancel, drag-and-drop, and clipboard paste (`src/features/chat/lib/attachmentPrep.ts`, `src/lib/crypto/fileCrypto.ts`, `src/features/chat/api/attachmentApi.ts`).
- **Lightbox & shared media browser:** Decrypts and previews images in `src/features/chat/components/ImageLightboxDialog.tsx` and lists shared conversation media/files/voice notes in `src/features/chat/components/SharedMediaPanel.tsx`.
- **Voice notes:** Records audio via browser `MediaRecorder` with live level bars (`src/features/chat/hooks/useVoiceRecorder.ts`, `src/features/chat/components/VoiceRecorderBar.tsx`) and renders decrypted waveform playback in `src/features/chat/components/VoiceNotePlayer.tsx`.

### Power Features, Safety & PWA

- **Command palette & global keyboard shortcuts:** Opens via `Ctrl/Cmd+K`, alongside `Ctrl/Cmd+Shift+N`, `Ctrl/Cmd+Shift+D`, and `Alt+ArrowUp`/`Alt+ArrowDown` (`src/features/chat/components/CommandPaletteDialog.tsx`, `src/features/chat/hooks/useGlobalShortcuts.ts`).
- **On-device decrypted message search:** Searches cached and recent conversation messages entirely in memory without sending plaintext to the server (`src/features/chat/lib/deviceSearch.ts`).
- **Pin, mute, archive, star, block & report:** Manages per-member preferences (`src/features/chat/api/conversationPrefsApi.ts`), per-user starred messages (`src/features/chat/components/StarredMessagesDialog.tsx`), user blocking (`src/features/chat/api/conversationDetailsApi.ts`), and abuse reporting (`src/features/chat/components/ReportDialog.tsx`).
- **In-app notifications, unread tab title & sound:** Displays in-app toasts (`src/components/ui/Toast.tsx`), updates `document.title` (`(N) Relay`) via `src/features/chat/hooks/useUnreadEffects.ts`, and toggles Web Audio notification chimes via `src/features/chat/lib/notificationSound.ts`.
- **Web Push notifications:** Dispatches VAPID-signed, metadata-only pushes (`New private message`, no plaintext) from `api/push.ts` on `public.messages` inserts via the `push_on_message_insert` webhook, skipping senders, muted chats, and blocked pairs, deleting `404`/`410` endpoints, and requesting permission only after a user click (`src/features/notifications/components/PushNotificationsCard.tsx`, `src/features/notifications/api/pushApi.ts`, `public/sw.js`).
- **Responsive UI, motion & installable PWA:** Adapts between desktop nav rail + 3-pane layout (`DesktopNavRail.tsx`, `DesktopChatContainer.tsx`), tablet 2-pane + sheet, and mobile 1-screen push + bottom bar (`MobileChatContainer.tsx`), centralizes Motion presets in `src/lib/motion.ts`, and provides offline app-shell caching (`public/manifest.webmanifest`, `public/sw.js`).

---

## Known Limitations

- **Live sign-up email rate limits & unrun audits:** Live checks on `https://relay-jinangs-projects.vercel.app` verified public page load without Vercel auth, deep-link refresh, onboarding, two-way chat, `/api/push` webhook responses (`200`), and live browser Web Push delivery with zero console/CSP errors after auth. Hosted UI `signUp` hit Supabase Auth's default email rate limit (`429`), so live test accounts were confirmed via admin setup before live sign-in and onboarding; Mobile Lighthouse and a full live security red-team pass have not been run yet.
- **End-to-end encryption scope limits:** As detailed in [docs/SECURITY.md](SECURITY.md), Relay does not implement per-message forward secrecy (compromise of a room key version exposes messages encrypted under that version), metadata (sender, timestamps, recipients, reactions, storage sizes) is visible to Supabase, and identity keys rely on Trust-On-First-Use unless peers manually compare security codes.
- **Email/password auth only:** Third-party OAuth sign-in (such as Google) is not implemented.
- **Recent Playwright E2E regression status:** After the latest UI-only animation refactor and Milestone C `useInboxRealtime` toast changes, UI checks run via `npm run check`; the Playwright E2E suite (`npm run test:e2e:auth`) has not been re-run after those updates.

---

## Diagrams

### 1. System Architecture

```mermaid
flowchart LR
  Browser["Browser SPA (React 19 + Web Crypto + IndexedDB)"]
  SW["Service Worker & Web Manifest (/sw.js)"]
  Vercel["Vercel Static Hosting + Security Headers / CSP"]
  PushFn["Vercel Node Function (/api/push)"]
  Auth["Supabase Auth"]
  DB["Supabase Postgres (RLS, RPCs, Triggers)"]
  RT["Supabase Realtime (Private Broadcast & Presence)"]
  Storage["Supabase Storage (avatars & encrypted attachments)"]

  Browser <--> SW
  Browser --> Vercel
  Browser <--> Auth
  Browser <--> DB
  Browser <--> RT
  Browser <--> Storage
  DB -->|"realtime.broadcast_changes"| RT
  DB -->|"pg_net webhook (x-relay-webhook-secret)"| PushFn
  PushFn -->|"Web Push (VAPID)"| SW
```

### 2. Entity-Relationship Diagram

```mermaid
erDiagram
  profiles {
    uuid id PK
    citext username UK
    text display_name
    text avatar_path
    text bio
    timestamptz last_seen_at
    timestamptz created_at
  }
  user_keys {
    uuid user_id PK
    jsonb public_key
    text encrypted_private_key
    text salt
    text iv
    int kdf_iterations
    timestamptz updated_at
  }
  conversations {
    uuid id PK
    conversation_type type
    text title
    text avatar_path
    text dm_key UK
    uuid created_by FK
    timestamptz last_message_at
    int current_key_version
  }
  conversation_members {
    uuid conversation_id PK
    uuid user_id PK
    conversation_role role
    timestamptz joined_at
    timestamptz left_at
    bigint last_delivered_message_id FK
    bigint last_read_message_id FK
    timestamptz muted_until
    timestamptz pinned_at
    timestamptz archived_at
    text chat_theme
  }
  conversation_keys {
    uuid conversation_id PK
    int key_version PK
    uuid user_id PK
    uuid wrapped_by FK
    text wrapped_key
    text iv
  }
  messages {
    bigint id PK
    uuid conversation_id FK
    uuid sender_id FK
    uuid client_id UK
    message_kind kind
    text ciphertext
    text iv
    int key_version
    bigint reply_to_id FK
    timestamptz created_at
    timestamptz edited_at
    timestamptz deleted_at
  }
  message_reactions {
    bigint message_id PK
    uuid user_id PK
    text emoji PK
  }
  attachments {
    uuid id PK
    bigint message_id FK
    text storage_path UK
    bigint size_bytes
    text iv
    text mime_type
  }
  starred_messages {
    uuid user_id PK
    bigint message_id PK
    timestamptz created_at
  }
  blocks {
    uuid blocker_id PK
    uuid blocked_id PK
  }
  reports {
    uuid id PK
    uuid reporter_id FK
    uuid reported_user_id FK
    uuid conversation_id FK
    bigint message_id FK
    text reason
    text details
  }
  push_subscriptions {
    uuid id PK
    uuid user_id FK
    text endpoint UK
    text p256dh
    text auth
  }

  profiles ||--o| user_keys : "owns"
  profiles ||--o{ conversation_members : "joins"
  conversations ||--o{ conversation_members : "has"
  conversations ||--o{ conversation_keys : "versions"
  profiles ||--o{ conversation_keys : "receives"
  conversations ||--o{ messages : "contains"
  profiles ||--o{ messages : "sends"
  messages ||--o{ messages : "replies to"
  messages ||--o{ message_reactions : "has"
  messages ||--o{ attachments : "attaches"
  messages ||--o{ starred_messages : "starred in"
  profiles ||--o{ starred_messages : "stars"
  profiles ||--o{ blocks : "blocks"
  profiles ||--o{ reports : "submits"
  profiles ||--o{ push_subscriptions : "registers"
```

### 3. Sending & Receiving an Encrypted Message

```mermaid
sequenceDiagram
  actor Sender
  participant Crypto as "Web Crypto (AES-256-GCM)"
  participant DB as "Postgres (messages + trigger)"
  participant RT as "Realtime Private Channels"
  participant Recipient

  Sender->>Crypto: "Ensure current room key (unwrapped in memory)"
  Sender->>Crypto: "Encrypt attachment bytes + encode JSON payload"
  Sender->>Crypto: "Encrypt message with fresh 12B IV + binary AAD"
  Crypto-->>Sender: "ciphertext + iv + key_version"
  Sender->>DB: "INSERT into messages (with RLS & rate-limit guard)"
  DB->>RT: "Broadcast changes on conversation:{id} & user:{id}"
  RT-->>Recipient: "Push message insert event"
  Recipient->>DB: "Fetch conversation_keys if version missing locally"
  Recipient->>Crypto: "Unwrap room key (ECDH + HKDF) & decrypt with AAD"
  Crypto-->>Recipient: "Verified plaintext rendered as React text"
```

### 4. Key Setup, Second-Device Unlock & Group Key Rotation

```mermaid
sequenceDiagram
  actor User
  participant IDB as "IndexedDB (Non-extractable CryptoKey)"
  participant KDF as "Web Crypto (PBKDF2 + ECDH)"
  participant DB as "Postgres (user_keys / rotate_conversation_key)"

  Note over User,DB: First-Device Setup
  User->>KDF: "Enter chat password"
  KDF->>KDF: "Generate ECDH P-256 pair & wrap private key via PBKDF2-SHA256"
  KDF->>DB: "Upsert public JWK + encrypted private key + salt + IV"
  KDF->>IDB: "Store non-extractable private CryptoKey scoped by user_id"

  Note over User,DB: Second-Device Unlock
  User->>DB: "Fetch own encrypted_private_key row"
  User->>KDF: "Derive AES key from chat password + unwrap private key"
  KDF->>IDB: "Cache non-extractable CryptoKey locally"

  Note over User,DB: Group Key Rotation (Removal, Leave, or Missing Key Envelope)
  User->>DB: "Fetch active members' public keys (get_conversation_members)"
  User->>KDF: "Generate fresh AES-256-GCM key & wrap for each active member"
  User->>DB: "Call rotate_conversation_key / remove_member with expected_version"
  DB-->>User: "Advance current_key_version atomically (optimistic lock)"
```

### 5. Frontend Folder Structure & Layering

```mermaid
flowchart TD
  App["src/App.tsx (Routes, MotionConfig, Providers)"]
  UI["src/components/ui/ (Shared accessible Radix + Motion primitives)"]
  Motion["src/lib/motion.ts & src/styles/tokens.css"]
  Comp["src/features/<name>/components/ (Presentation & UI state)"]
  Hooks["src/features/<name>/hooks/ (TanStack Query, Zustand, Realtime)"]
  API["src/features/<name>/api/ (Validated Supabase queries & RPCs)"]
  LibCrypto["src/lib/crypto/ (Web Crypto API & IndexedDB key store)"]
  Supa["src/lib/supabase.ts (Typed Supabase client)"]

  App --> UI
  App --> Comp
  UI --> Motion
  Comp --> UI
  Comp --> Motion
  Comp --> Hooks
  Hooks --> API
  Hooks --> LibCrypto
  API --> Supa
  API --> LibCrypto
```
