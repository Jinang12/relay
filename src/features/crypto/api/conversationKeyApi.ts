import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import {
  generateConversationKey,
  unwrapConversationKey,
  wrapConversationKey,
} from '@/lib/crypto/conversationKey';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { supabase } from '@/lib/supabase';

export async function ensureConversationKey(params: {
  conversationId: string;
  myUserId: string;
  myIdentity: UnlockedIdentity;
  forceRotate?: boolean;
}): Promise<{ keyVersion: number; key: CryptoKey }> {
  const { conversationId, myUserId, myIdentity, forceRotate = false } = params;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const convRes = await supabase
      .from('conversations')
      .select('current_key_version')
      .eq('id', conversationId)
      .single();
    if (convRes.error) {
      throw convRes.error;
    }
    const currentVersion = convRes.data.current_key_version;

    const myKeyRes = await supabase
      .from('conversation_keys')
      .select('wrapped_key, iv, wrapped_by')
      .eq('conversation_id', conversationId)
      .eq('key_version', currentVersion)
      .eq('user_id', myUserId)
      .maybeSingle();
    if (myKeyRes.error) {
      throw myKeyRes.error;
    }

    if (myKeyRes.data && !forceRotate) {
      const wrapperId = myKeyRes.data.wrapped_by ?? myUserId;
      const wrapperKeys = await fetchPublicKeysForUsers([wrapperId]);
      const wrapperJwk = wrapperKeys.get(wrapperId) ?? myIdentity.publicJwk;
      try {
        const unwrapped = await unwrapConversationKey(
          myKeyRes.data.wrapped_key,
          myKeyRes.data.iv,
          myIdentity.privateKey,
          wrapperJwk,
          conversationId,
          currentVersion,
        );
        return { keyVersion: currentVersion, key: unwrapped };
      } catch {
        if (attempt > 0) {
          throw new Error('Unable to unwrap conversation key after rotation.');
        }
      }
    }

    const membersRes = await supabase
      .from('conversation_members')
      .select('user_id')
      .eq('conversation_id', conversationId)
      .is('left_at', null);
    if (membersRes.error) {
      throw membersRes.error;
    }

    const memberIds = membersRes.data.map((m) => m.user_id);
    const pubKeys = await fetchPublicKeysForUsers(memberIds);
    const nextVersion = currentVersion + 1;
    const rawConvKey = await generateConversationKey();

    const wrappedEntries: Array<{ user_id: string; wrapped_key: string; iv: string }> = [];
    for (const memberId of memberIds) {
      const peerJwk = pubKeys.get(memberId);
      if (!peerJwk) continue;
      const wrapped = await wrapConversationKey(
        rawConvKey,
        myIdentity.privateKey,
        peerJwk,
        conversationId,
        nextVersion,
      );
      wrappedEntries.push({
        user_id: memberId,
        wrapped_key: wrapped.wrappedKey,
        iv: wrapped.iv,
      });
    }

    const rotRes = await supabase.rpc('rotate_conversation_key', {
      p_conversation_id: conversationId,
      p_wrapped_keys: wrappedEntries,
      p_expected_key_version: currentVersion,
    });

    if (!rotRes.error) {
      const myEntry = wrappedEntries.find((entry) => entry.user_id === myUserId);
      if (!myEntry) {
        throw new Error('Missing local wrapped key entry.');
      }
      const key = await unwrapConversationKey(
        myEntry.wrapped_key,
        myEntry.iv,
        myIdentity.privateKey,
        myIdentity.publicJwk,
        conversationId,
        rotRes.data,
      );
      return { keyVersion: rotRes.data, key };
    }

    if (rotRes.error.code !== '40001') {
      throw rotRes.error;
    }
  }

  throw new Error('Failed to synchronize conversation key rotation.');
}
