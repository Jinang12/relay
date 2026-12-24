import { reportSchema, type ReportReason } from '@/features/chat/types/chatTypes';
import { supabase } from '@/lib/supabase';

export async function setConversationPinApi(params: {
  conversationId: string;
  userId: string;
  pinned: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .update({ pinned_at: params.pinned ? new Date().toISOString() : null })
    .eq('conversation_id', params.conversationId)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function setConversationMuteApi(params: {
  conversationId: string;
  userId: string;
  mutedUntil: string | null;
}): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .update({ muted_until: params.mutedUntil })
    .eq('conversation_id', params.conversationId)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function setConversationArchiveApi(params: {
  conversationId: string;
  userId: string;
  archived: boolean;
}): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .update({ archived_at: params.archived ? new Date().toISOString() : null })
    .eq('conversation_id', params.conversationId)
    .eq('user_id', params.userId);
  if (error) throw error;
}

export async function submitReportApi(params: {
  reporterId: string;
  reportedUserId?: string | null;
  conversationId?: string | null;
  messageId?: number | null;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const parsed = reportSchema.parse({ reason: params.reason, details: params.details });
  const { error } = await supabase.from('reports').insert({
    reporter_id: params.reporterId,
    reported_user_id: params.reportedUserId ?? null,
    conversation_id: params.conversationId ?? null,
    message_id: params.messageId ?? null,
    reason: parsed.reason,
    details: parsed.details,
  });
  if (error) throw error;
}
