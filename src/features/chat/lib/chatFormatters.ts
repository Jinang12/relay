export function formatListTimestamp(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  if (isSameDay(date, now)) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return 'Yesterday';
  }
  const diffDays = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatDateSeparator(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  if (isSameDay(date, now)) {
    return 'Today';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

export function formatLastSeenLabel(iso: string | null | undefined, isOnline: boolean): string {
  if (isOnline) return 'Online';
  if (!iso) return 'Offline';
  const elapsedMs = Date.now() - new Date(iso).getTime();
  if (elapsedMs < 90_000) return 'Online';
  const mins = Math.floor(elapsedMs / 60_000);
  if (mins < 60) return `Active ${String(mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Active ${String(hours)}h ago`;
  return `Active ${new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function shouldGroupMessages(
  prev: { senderId: string; createdAt: string } | undefined,
  curr: { senderId: string; createdAt: string },
): boolean {
  if (!prev) return false;
  if (prev.senderId !== curr.senderId) return false;
  const prevDate = new Date(prev.createdAt);
  const currDate = new Date(curr.createdAt);
  if (!isSameDay(prevDate, currDate)) return false;
  return currDate.getTime() - prevDate.getTime() <= 5 * 60_000;
}
