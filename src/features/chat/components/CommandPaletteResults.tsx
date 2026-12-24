import { MessageSquare, User } from 'lucide-react';
import { motion } from 'motion/react';
import type { SearchUserMatch } from '@/features/chat/api/conversationApi';
import { formatListTimestamp } from '@/features/chat/lib/chatFormatters';
import type { PaletteAction } from '@/features/chat/lib/commandPaletteActions';
import type { DeviceMessageHit } from '@/features/chat/lib/deviceSearch';
import type { ConversationSummary } from '@/features/chat/types/chatTypes';
import { listRowTransition } from '@/lib/motion';

export function CommandPaletteResults({
  actions,
  chats,
  people,
  messageHits,
  onSelectConversation,
  onSelectPerson,
}: {
  actions: PaletteAction[];
  chats: ConversationSummary[];
  people: SearchUserMatch[];
  messageHits: DeviceMessageHit[];
  onSelectConversation: (conversationId: string) => void;
  onSelectPerson: (userId: string) => void;
}) {
  return (
    <div className="flex max-h-80 flex-col gap-3 overflow-y-auto">
      {actions.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Actions
          </span>
          {actions.map((act, index) => (
            <motion.button
              key={act.id}
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={listRowTransition(index)}
              onClick={act.run}
              className="flex min-h-11 items-center justify-between gap-2 rounded-[6px] px-2.5 text-left text-[13px] font-medium text-ink hover:bg-canvas"
            >
              <span className="flex items-center gap-2.5">
                {act.icon}
                <span>{act.label}</span>
              </span>
              {act.shortcut && (
                <kbd className="font-mono text-[11px] text-muted">{act.shortcut}</kbd>
              )}
            </motion.button>
          ))}
        </div>
      )}

      {chats.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Chats
          </span>
          {chats.map((chat, index) => (
            <motion.button
              key={chat.conversationId}
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={listRowTransition(index)}
              onClick={() => {
                onSelectConversation(chat.conversationId);
              }}
              className="flex min-h-11 items-center justify-between gap-2 rounded-[6px] px-2.5 text-left text-[13px] text-ink hover:bg-canvas"
            >
              <span className="flex min-w-0 items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-muted" />
                <span className="truncate font-medium">{chat.displayName}</span>
              </span>
              <span className="max-w-[45%] truncate text-[12px] text-muted">
                {chat.lastPreviewText}
              </span>
            </motion.button>
          ))}
        </div>
      )}

      {people.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            People
          </span>
          {people.slice(0, 5).map((person, index) => (
            <motion.button
              key={person.id}
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={listRowTransition(index)}
              onClick={() => {
                onSelectPerson(person.id);
              }}
              className="flex min-h-11 items-center justify-between gap-2 rounded-[6px] px-2.5 text-left text-[13px] text-ink hover:bg-canvas"
            >
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted" />
                <span className="font-medium">{person.displayName}</span>
                <span className="text-muted">@{person.username}</span>
              </span>
              <span className="text-[12px] font-medium text-accent">Chat</span>
            </motion.button>
          ))}
        </div>
      )}

      {messageHits.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Messages on this device
          </span>
          {messageHits.map((hit, index) => (
            <motion.button
              key={hit.messageId}
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={listRowTransition(index)}
              onClick={() => {
                onSelectConversation(hit.conversationId);
              }}
              className="flex min-h-12 flex-col justify-center rounded-[6px] px-2.5 py-1.5 text-left hover:bg-canvas"
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-semibold text-ink">{hit.conversationName}</span>
                <span className="font-mono text-muted">{formatListTimestamp(hit.createdAt)}</span>
              </div>
              <span className="truncate text-[13px] text-muted">{hit.text}</span>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
