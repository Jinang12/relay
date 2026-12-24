import { create } from 'zustand';
import { clearConversationKeyCache } from '@/features/chat/api/keyCacheApi';
import type { EditingTarget, PendingMessage, ReplyPreview } from '@/features/chat/types/chatTypes';

const uploadAbortControllers = new Map<string, AbortController>();

export function registerUploadAbort(clientId: string, controller: AbortController): void {
  uploadAbortControllers.set(clientId, controller);
}

export function clearUploadAbort(clientId: string): void {
  uploadAbortControllers.delete(clientId);
}

export function abortPendingUpload(clientId: string): void {
  const controller = uploadAbortControllers.get(clientId);
  if (controller) {
    controller.abort();
    uploadAbortControllers.delete(clientId);
  }
}

interface ChatUiState {
  activeConversationId: string | null;
  mobileView: 'list' | 'thread';
  detailsOpenDesktop: boolean;
  detailsOpenSheet: boolean;
  newChatOpen: boolean;
  searchFilter: string;
  drafts: Record<string, string>;
  replyTo: Record<string, ReplyPreview | null>;
  editingByConv: Record<string, EditingTarget | null>;
  pendingByConv: Record<string, PendingMessage[]>;
  passwordDialogOpen: boolean;
  pendingUnlockedAction: (() => void) | null;
  setActiveConversation: (id: string | null) => void;
  setMobileView: (view: 'list' | 'thread') => void;
  toggleDetailsDesktop: () => void;
  setDetailsOpenSheet: (open: boolean) => void;
  setNewChatOpen: (open: boolean) => void;
  setSearchFilter: (q: string) => void;
  setDraft: (conversationId: string, text: string) => void;
  clearDraft: (conversationId: string) => void;
  setReplyTo: (conversationId: string, reply: ReplyPreview | null) => void;
  setEditingTarget: (conversationId: string, target: EditingTarget | null) => void;
  addPendingMessage: (msg: PendingMessage) => void;
  updatePendingProgress: (conversationId: string, clientId: string, progress: number) => void;
  markPendingFailed: (conversationId: string, clientId: string, errorMessage: string) => void;
  markPendingSending: (conversationId: string, clientId: string) => void;
  removePendingMessage: (conversationId: string, clientId: string) => void;
  openPasswordPrompt: (onUnlocked?: () => void) => void;
  setPasswordDialogOpen: (open: boolean) => void;
  consumePendingUnlockedAction: () => void;
  resetChatSession: () => void;
}

export const useChatStore = create<ChatUiState>((set, get) => ({
  activeConversationId: null,
  mobileView: 'list',
  detailsOpenDesktop: false,
  detailsOpenSheet: false,
  newChatOpen: false,
  searchFilter: '',
  drafts: {},
  replyTo: {},
  editingByConv: {},
  pendingByConv: {},
  passwordDialogOpen: false,
  pendingUnlockedAction: null,

  setActiveConversation: (id) => {
    set({ activeConversationId: id, mobileView: id ? 'thread' : 'list', detailsOpenSheet: false });
  },
  setMobileView: (view) => {
    set({ mobileView: view });
  },
  toggleDetailsDesktop: () => {
    set((s) => ({ detailsOpenDesktop: !s.detailsOpenDesktop }));
  },
  setDetailsOpenSheet: (open) => {
    set({ detailsOpenSheet: open });
  },
  setNewChatOpen: (open) => {
    set({ newChatOpen: open });
  },
  setSearchFilter: (q) => {
    set({ searchFilter: q });
  },
  setDraft: (conversationId, text) => {
    set((s) => ({ drafts: { ...s.drafts, [conversationId]: text } }));
  },
  clearDraft: (conversationId) => {
    set((s) => ({
      drafts: Object.fromEntries(
        Object.entries(s.drafts).filter(([key]) => key !== conversationId),
      ),
    }));
  },
  setReplyTo: (conversationId, reply) => {
    set((s) => ({ replyTo: { ...s.replyTo, [conversationId]: reply } }));
  },
  setEditingTarget: (conversationId, target) => {
    set((s) => ({ editingByConv: { ...s.editingByConv, [conversationId]: target } }));
  },
  addPendingMessage: (msg) => {
    set((s) => {
      const existing = s.pendingByConv[msg.conversationId] ?? [];
      return {
        pendingByConv: {
          ...s.pendingByConv,
          [msg.conversationId]: [...existing.filter((p) => p.clientId !== msg.clientId), msg],
        },
      };
    });
  },
  updatePendingProgress: (conversationId, clientId, progress) => {
    set((s) => ({
      pendingByConv: {
        ...s.pendingByConv,
        [conversationId]: (s.pendingByConv[conversationId] ?? []).map((p) =>
          p.clientId === clientId ? { ...p, uploadProgress: progress } : p,
        ),
      },
    }));
  },
  markPendingFailed: (conversationId, clientId, errorMessage) => {
    set((s) => ({
      pendingByConv: {
        ...s.pendingByConv,
        [conversationId]: (s.pendingByConv[conversationId] ?? []).map((p) =>
          p.clientId === clientId ? { ...p, status: 'failed', errorMessage } : p,
        ),
      },
    }));
  },
  markPendingSending: (conversationId, clientId) => {
    set((s) => ({
      pendingByConv: {
        ...s.pendingByConv,
        [conversationId]: (s.pendingByConv[conversationId] ?? []).map((p) =>
          p.clientId === clientId
            ? { ...p, status: 'sending', uploadProgress: 0, errorMessage: undefined }
            : p,
        ),
      },
    }));
  },
  removePendingMessage: (conversationId, clientId) => {
    abortPendingUpload(clientId);
    set((s) => ({
      pendingByConv: {
        ...s.pendingByConv,
        [conversationId]: (s.pendingByConv[conversationId] ?? []).filter(
          (p) => p.clientId !== clientId,
        ),
      },
    }));
  },
  openPasswordPrompt: (onUnlocked) => {
    set({ passwordDialogOpen: true, pendingUnlockedAction: onUnlocked ?? null });
  },
  setPasswordDialogOpen: (open) => {
    set((s) => ({
      passwordDialogOpen: open,
      pendingUnlockedAction: open ? s.pendingUnlockedAction : null,
    }));
  },
  consumePendingUnlockedAction: () => {
    const fn = get().pendingUnlockedAction;
    set({ pendingUnlockedAction: null, passwordDialogOpen: false });
    if (fn) fn();
  },
  resetChatSession: () => {
    for (const controller of uploadAbortControllers.values()) controller.abort();
    uploadAbortControllers.clear();
    clearConversationKeyCache();
    set({
      activeConversationId: null,
      mobileView: 'list',
      detailsOpenDesktop: false,
      detailsOpenSheet: false,
      newChatOpen: false,
      searchFilter: '',
      drafts: {},
      replyTo: {},
      editingByConv: {},
      pendingByConv: {},
      passwordDialogOpen: false,
      pendingUnlockedAction: null,
    });
  },
}));
