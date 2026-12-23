# Relay Design Specification

## 1. Product Direction

Relay is a precise, calm, desktop-grade end-to-end encrypted messenger inspired by the clarity of Linear and Things. Every surface prioritizes legibility, predictable spatial hierarchy, and cryptographic transparency without visual noise.

### Strictly Forbidden

- Purple gradients, multi-stop decorative gradients, or ambient background glows
- Glassmorphism, frosted blur panels, or floating translucent cards
- Glowing blobs or decorative illustrations
- Emoji used as UI icons (use `lucide-react` exclusively)
- Three-card marketing landing pages or oversized hero sections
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
| `--color-accent`         | `#2B4BF2` | `#7389FF` | Primary actions, own messages, unread state      |
| `--color-accent-ink`     | `#FFFFFF` | `#0D0F11` | Text/icons placed on `--color-accent`            |

### Semantic Status Tokens

| Token                     | Light     | Dark      | Role                                     |
| :------------------------ | :-------- | :-------- | :--------------------------------------- |
| `--color-danger`          | `#B42318` | `#F97066` | Destructive actions, validation errors   |
| `--color-danger-surface`  | `#FEF3F2` | `#2B1414` | Error banners and destructive hover tint |
| `--color-success`         | `#067647` | `#47CD89` | Verified keys, online/encrypted status   |
| `--color-success-surface` | `#ECFDF3` | `#0F2419` | Verification confirmation surface        |
| `--color-warning`         | `#B54708` | `#F79009` | Offline banner, key-change warning       |
| `--color-warning-surface` | `#FFFAEB` | `#291D0D` | Offline/warning banner surface           |

### Accent Discipline

`--color-accent` is reserved strictly for:

1. Primary actions (primary buttons, focus rings, active primary selections)
2. Own outgoing message bubbles
3. Unread badges and unread indicators

### WCAG AA Contrast Verification

- Light ink `#111416` on `#FFFFFF` (18.6:1) and `#F6F7F7` (17.3:1)
- Light muted `#636B73` on `#FFFFFF` (5.38:1) and `#F6F7F7` (5.01:1)
- Light accent `#2B4BF2` with `#FFFFFF` ink (6.19:1)
- Dark ink `#ECEEF0` on `#0D0F11` (16.5:1) and `#15181B` (15.1:1)
- Dark muted `#9199A1` on `#0D0F11` (6.89:1) and `#15181B` (6.30:1)
- Dark accent `#7389FF` with `#0D0F11` ink (6.16:1); white text on `#7389FF` (3.11:1) is forbidden

---

## 3. Typography

Fonts are self-hosted via `@fontsource/instrument-sans` and `@fontsource/jetbrains-mono`. No external font CDNs are used.

- **UI Font (`--font-sans`):** `'Instrument Sans'`, system-ui, -apple-system, sans-serif
- **Mono Font (`--font-mono`):** `'JetBrains Mono'`, ui-monospace, monospace (reserved for timestamps, unread counters, security codes, and key fingerprints; always uses `tabular-nums`)

### Type Scale

| Token       | Size   | Line Height | Weight        | Usage                                             |
| :---------- | :----- | :---------- | :------------ | :------------------------------------------------ |
| `--text-12` | `12px` | `16px`      | `400` / `500` | Timestamps, security codes, badges, captions      |
| `--text-13` | `13px` | `18px`      | `400` / `500` | Secondary metadata, helper text, tooltip copy     |
| `--text-15` | `15px` | `22px`      | `400` / `500` | Message body, form inputs, list item titles       |
| `--text-17` | `17px` | `24px`      | `600`         | Thread header, dialog/sheet titles, section heads |
| `--text-22` | `22px` | `28px`      | `600`         | Primary view headings                             |
| `--text-28` | `28px` | `34px`      | `600`         | Empty state or onboarding display titles          |

---

## 4. Spacing, Shape & Elevation

- **Spacing Grid:** Strict `4px` base unit (`4, 8, 12, 16, 20, 24, 32, 40, 48`).
- **Radii:**
  - Controls (`--radius-control`): `6px` (buttons, inputs, dropdown menus, dialogs, tooltips, badges)
  - Message bubbles (`--radius-bubble`): `14px`
  - Avatars & status dots: `9999px`
- **Borders & Shadows:**
  - Resting surfaces use `1px solid var(--color-line)` hairline borders and zero box-shadow.
  - Overlay surfaces (`Dialog`, `Sheet`, `Dropdown`, `Tooltip`, `Toast`) use `1px solid var(--color-line)` plus `--shadow-overlay`.
- **Grouped Message Rail:**
  - Consecutive messages from the same sender share a fixed left rail (`36px` avatar slot + `12px` gap = `48px` content offset).
  - Only the first message in a group displays the `Avatar`, sender name, and group timestamp. Subsequent messages in the group align cleanly along the left rail (`4px` vertical gap within group, `16px` between groups).

---

## 5. Motion

- Global Motion wrapper: `<MotionConfig reducedMotion="user">`.
- Standard transitions: `120ms`–`220ms`, soft springs or ease-out curves, animating **`transform` and `opacity` only**. Never animate layout geometry (`width`, `height`, `top`, `left`).
- **Signature Decryption Motion (`DecryptText`):**
  - Plays **only** on newly arrived live messages; never on historical messages loaded from storage/API or during scroll virtualization.
  - Resolves from scrambled characters to plaintext in **under 350ms** (target `280ms`–`320ms`).
  - Completely **disabled** under `prefers-reduced-motion: reduce` (renders plaintext immediately).
  - **Hidden from screen readers:** the animated scrambling span carries `aria-hidden="true"`, while a visually hidden sibling holds the authentic plaintext immediately so assistive technologies never announce scrambled glyphs.

---

## 6. Responsive Layout Architecture

- **Desktop (`>= 1024px`):**
  - 3-column shell inside `100dvh`:
    1. Conversation list: `320px` fixed width, right hairline border
    2. Active thread: `1fr` flexible width (`min-w-0`), header + virtualized message rail + composer
    3. Collapsible details panel: `300px` fixed width when expanded, left hairline border
- **Tablet (`768px` – `1023px`):**
  - 2-column shell: Conversation list (`320px`) + Active thread (`1fr`).
  - Details panel opens inside a right-edge `Sheet`.
- **Mobile (`< 768px`):**
  - Single screen at a time (list OR thread OR details/settings) with `transform`/`opacity` push transitions (`180ms`).
  - Persistent bottom navigation on top-level tabs (`>= 44px` touch targets) with `env(safe-area-inset-bottom)`.
  - Viewport locked to `100dvh`; composer remains pinned above the on-screen keyboard with safe-area inset handling.

---

## 7. Required Screen States & Accessibility

- **Mandatory States on Every Screen:**
  1. **Loading:** Structural `Skeleton` placeholders matching layout geometry
  2. **Empty:** `EmptyState` with `lucide-react` icon, concise title/copy, and primary next step
  3. **Error:** Non-destructive error state with plain recovery action (retry)
  4. **Offline:** Clear offline banner/indicator using `--color-warning-surface` and queued-send clarity
- **Keyboard & Focus:**
  - Every interactive element is reachable via `Tab` and operable via keyboard (`Enter`, `Space`, `Escape`, arrow keys inside Radix menus).
  - Visible focus ring: `2px solid var(--color-accent)` with `2px` offset (`outline-offset: 2px`) on `:focus-visible`.
- **Touch Targets:**
  - Minimum `44px × 44px` hit target on all interactive buttons, icon buttons, inputs, and menu items.
- **Content Safety:**
  - Never render user-supplied content as raw HTML. Render plaintext safely via React text nodes.

---

## 8. Primitive Components (`src/components/ui`)

All primitives use Radix UI where behavioral accessibility primitives apply, `lucide-react` for icons, and semantic design tokens:

1. `Button` — `primary`, `secondary`, `ghost`, `danger` variants; `44px` minimum height; loading spinner state
2. `IconButton` — `44px × 44px` touch target; required `aria-label`; optional `Tooltip`
3. `Input` — `44px` height; label, hint, and error state with `aria-describedby` / `aria-invalid`; optional leading/trailing icon
4. `Avatar` — `sm` (`28px`), `md` (`36px`), `lg` (`44px`); initials fallback; optional presence indicator
5. `Badge` — `neutral`, `accent` (unread only), `success`, `warning`, `danger`
6. `Dialog` — Radix Dialog modal with `1px` hairline border, overlay shadow, focus trap, and `150ms` transform/opacity entrance
7. `Sheet` — Radix Dialog drawer (`right` or `bottom`) for tablet/mobile details and secondary workflows
8. `Dropdown` — Radix DropdownMenu with keyboard arrow navigation and `44px` minimum item height
9. `Tooltip` — Radix Tooltip with optional monospace keyboard shortcut cap
10. `Toast` — Radix Toast viewport and hook/store trigger for non-blocking feedback (`aria-live="polite"`)
11. `Skeleton` — Structural placeholder blocks adhering to reduced-motion rules
12. `EmptyState` — Framed `lucide-react` icon, title, concise description, and optional action slot
