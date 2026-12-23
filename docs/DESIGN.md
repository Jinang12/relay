# Relay Design Specification

## 1. Product Direction

Relay is a simple, friendly, fast messenger built so people enjoy talking with friends and teammates. Chat is the whole product: generous spacing, large clear names, soft rounded bubbles, one vivid accent, and customizable per-chat color themes. Every interaction feels warm and effortless without exposing security jargon or looking like a developer demo.

### Design Principles

- Plain human language everywhere: never display technical jargon such as "keys", "ciphertext", "AES", or "encryption setup"
- Ask for the user's **chat password** only when needed, explained in one plain sentence
- Keep privacy reassurance lightweight: a small lock icon with "Messages are private"; show security codes only inside contact details
- One obvious primary action per screen
- Warm empty state leading straight to **"Start a chat"**

### Strictly Forbidden

- Purple gradients, multi-stop decorative gradients, or ambient background glows
- Glassmorphism, frosted blur panels, or floating translucent cards
- Glowing blobs or decorative illustrations
- Emoji used as navigation or chrome UI icons (use `lucide-react` exclusively)
- Component showcase or demo routes inside the app
- Decrypt or text-scramble animations anywhere in the interface
- Shadows on resting surfaces (use hairline borders instead)

---

## 2. Color System

All colors are exposed as CSS custom properties in `src/styles/tokens.css` and mapped to Tailwind theme tokens in `src/index.css`. Theme switching applies `.dark` on the root `<html>` element.

### Core Palette

| Token                    | Light     | Dark      | Role                                             |
| :----------------------- | :-------- | :-------- | :----------------------------------------------- |
| `--color-canvas`         | `#F6F7F7` | `#0D0F11` | App shell background, sidebar, grouped rails     |
| `--color-surface`        | `#FFFFFF` | `#15181B` | Primary cards, thread pane, inputs, overlays     |
| `--color-surface-subtle` | `#ECEEF0` | `#1C2024` | Hover fills, incoming message bubbles, skeletons |
| `--color-ink`            | `#111416` | `#ECEEF0` | Primary text and primary icons                   |
| `--color-muted`          | `#636B73` | `#9199A1` | Secondary labels, metadata, timestamps           |
| `--color-line`           | `#E3E6E8` | `#25292E` | Hairline borders (`1px`) and dividers            |
| `--color-accent`         | `#2B4BF2` | `#7389FF` | Default vivid accent, primary CTAs, unread state |
| `--color-accent-ink`     | `#FFFFFF` | `#0D0F11` | Text/icons placed on `--color-accent`            |

### Per-Chat Color Themes

Each user can select a persistent accent theme per conversation, rendered on outgoing message bubbles and send actions while maintaining WCAG AA contrast (>= 4.5:1) in both light and dark modes:

| Theme     | Light Bubble / Ink    | Dark Bubble / Ink     |
| :-------- | :-------------------- | :-------------------- |
| `cobalt`  | `#2B4BF2` / `#FFFFFF` | `#7389FF` / `#0D0F11` |
| `emerald` | `#067647` / `#FFFFFF` | `#3CCB7F` / `#0D0F11` |
| `violet`  | `#6938EF` / `#FFFFFF` | `#A48AFB` / `#0D0F11` |
| `amber`   | `#B54708` / `#FFFFFF` | `#F79009` / `#0D0F11` |
| `rose`    | `#C01048` / `#FFFFFF` | `#F67096` / `#0D0F11` |
| `slate`   | `#344054` / `#FFFFFF` | `#98A2B3` / `#0D0F11` |

### Semantic Status Tokens

| Token                     | Light     | Dark      | Role                                 |
| :------------------------ | :-------- | :-------- | :----------------------------------- |
| `--color-danger`          | `#B42318` | `#F97066` | Destructive actions, send errors     |
| `--color-danger-surface`  | `#FEF3F2` | `#2B1414` | Error banners and retry states       |
| `--color-success`         | `#067647` | `#47CD89` | Online dots, read indicators         |
| `--color-success-surface` | `#ECFDF3` | `#0F2419` | Verified confirmation surface        |
| `--color-warning`         | `#B54708` | `#F79009` | Offline banner, security code notice |
| `--color-warning-surface` | `#FFFAEB` | `#291D0D` | Offline/warning banner surface       |

---

## 3. Typography

Fonts are self-hosted via `@fontsource/instrument-sans` and `@fontsource/jetbrains-mono`. No external font CDNs are used.

- **UI Font (`--font-sans`):** `'Instrument Sans'`, system-ui, -apple-system, sans-serif
- **Mono Font (`--font-mono`):** `'JetBrains Mono'`, ui-monospace, monospace (reserved for timestamps, unread counters, and security codes; always uses `tabular-nums`)

### Type Scale

| Token       | Size   | Line Height | Weight        | Usage                                          |
| :---------- | :----- | :---------- | :------------ | :--------------------------------------------- |
| `--text-12` | `12px` | `16px`      | `400` / `500` | Timestamps, security codes, badges, captions   |
| `--text-13` | `13px` | `18px`      | `400` / `500` | Previews, secondary metadata, helper copy      |
| `--text-15` | `15px` | `22px`      | `400` / `500` | Message body, composer input, contact names    |
| `--text-17` | `17px` | `24px`      | `600`         | Chat header names, sheet titles, section heads |
| `--text-22` | `22px` | `28px`      | `600`         | Primary view headings                          |
| `--text-28` | `28px` | `34px`      | `600`         | Empty state and welcome titles                 |

---

## 4. Spacing, Shape & Elevation

- **Spacing Grid:** Generous `4px` base unit (`4, 8, 12, 16, 20, 24, 32, 40, 48`).
- **Radii:**
  - Controls (`--radius-control`): `6px` (buttons, inputs, menus, dialogs)
  - Message bubbles (`--radius-bubble`): `16px` soft rounded bubbles with subtle tail tightening inside sender groups
  - Avatars & status dots: `9999px`
- **Borders & Shadows:**
  - Resting surfaces use `1px solid var(--color-line)` hairline borders and zero box-shadow.
  - Overlay surfaces (`Dialog`, `Sheet`, `Dropdown`, `Tooltip`, `Toast`) use `1px solid var(--color-line)` plus `--shadow-overlay`.
- **Grouped Messages & Date Separators:**
  - Consecutive messages from the same sender within 5 minutes on the same day group tightly (`4px` gap within group, `16px` between groups), showing one avatar and sender metadata per group.
  - Clean centered date pills (`Today`, `Yesterday`, or formatted date) separate distinct calendar days.

---

## 5. Motion (Motion Library)

- Global wrapper: `<MotionConfig reducedMotion="user">` so OS/browser reduced-motion preferences disable springs automatically.
- Springs strictly animate **`transform` and `opacity` only** over `150ms`–`300ms`:
  1. **Outgoing Send Pop:** Newly sent messages pop up from the composer corner (`scale` + `y` + `opacity` spring).
  2. **Incoming Slide:** Newly arrived live messages slide and fade in (`x` + `opacity`). History pagination never animates entrance.
  3. **Chat List Reorder:** `LayoutGroup` + `layout="position"` smoothly reorders chats when unread/new messages move threads to the top.
  4. **Typing Dots:** Soft staggered vertical pulse inside an incoming typing pill.
  5. **Send Button Morph:** Smooth scale/opacity crossfade between `Mic` (empty draft) and `ArrowUp` (ready to send).
  6. **Shared-Element Avatar:** `layoutId` transfers the conversation avatar smoothly from the chat list to the active chat header.
  7. **Swipe to Reply:** Horizontal drag gesture on message bubbles snaps back and sets the quoted reply target.
  8. **Reaction Burst:** Elastic spring pop on new or toggled emoji reaction chips.
  9. **Mobile Page Pushes & Sheets:** Directional slide transitions (`x` + `opacity`) between list/thread and spring-animated sheets.

---

## 6. Responsive Layout Architecture

- **Desktop (`>= 1024px`):**
  - 3-column shell inside `100dvh`:
    1. Chat list (`320px` fixed width, right hairline border)
    2. Active chat (`1fr` flexible, `min-w-0`, header + virtualized messages + auto-growing composer)
    3. Collapsible contact details (`300px` fixed width when open, left hairline border)
- **Tablet (`768px` – `1023px`):**
  - 2-column shell: Chat list (`320px`) + Active chat (`1fr`). Contact details open inside a right-edge `Sheet`.
- **Mobile (`< 768px`):**
  - One screen at a time (`list` or `thread`) with spring push transitions, back button in thread header, persistent bottom navigation (`Chats`, `Profile`) on top-level views (`>= 44px` touch targets) with `env(safe-area-inset-bottom)`, `100dvh`, and composer pinned above the keyboard.

---

## 7. Required States, Accessibility & Primitives (`src/components/ui`)

- **Every screen covers:** loading (`Skeleton`), empty (`EmptyState` leading straight to the next step), error (plain retry), and offline (`WifiOff` warning banner with failed-send retry).
- **Keyboard, Focus & Targets:** Full keyboard reachability, `:focus-visible` `2px` accent ring, `>= 44px` minimum interactive touch targets, plaintext rendered only as React text nodes.
- **Kept Primitives:** `Button`, `IconButton`, `Input`, `Avatar`, `Badge`, `Dialog`, `Sheet`, `Dropdown`, `Tooltip`, `Toast`, `Skeleton`, `EmptyState`.
