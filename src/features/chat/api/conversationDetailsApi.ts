import { supabase } from '@/lib/supabase';

export async function fetchPeerDetailsApi(params: {
  conversationId: string;
  otherUserId: string;
}): Promise<{
  lastReadMessageId: number | null;
  lastSeenAt: string | null;
  bio: string;
  isBlocked: boolean;
}> {
  const [memberRes, profileRes, blockRes] = await Promise.all([
    supabase
      .from('conversation_members')
      .select('last_read_message_id')
      .eq('conversation_id', params.conversationId)
      .eq('user_id', params.otherUserId)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('last_seen_at, bio')
      .eq('id', params.otherUserId)
      .maybeSingle(),
    supabase.from('blocks').select('blocked_id').eq('blocked_id', params.otherUserId).maybeSingle(),
  ]);

  if (memberRes.error) throw memberRes.error;
  if (profileRes.error) throw profileRes.error;
  if (blockRes.error) throw blockRes.error;

  return {
    lastReadMessageId: memberRes.data?.last_read_message_id ?? null,
    lastSeenAt: profileRes.data?.last_seen_at ?? null,
    bio: profileRes.data?.bio ?? '',
    isBlocked: Boolean(blockRes.data),
  };
}

export async function setBlockUserApi(params: {
  myUserId: string;
  otherUserId: string;
  block: boolean;
}): Promise<void> {
  if (params.block) {
    const { error } = await supabase
      .from('blocks')
      .upsert(
        { blocker_id: params.myUserId, blocked_id: params.otherUserId },
        { onConflict: 'blocker_id,blocked_id' },
      );
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', params.myUserId)
    .eq('blocked_id', params.otherUserId);
  if (error) throw error;
}
