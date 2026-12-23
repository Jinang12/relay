import type { ProfileRow } from '@/features/profile/types/profileTypes';
import { supabase } from '@/lib/supabase';

export async function fetchMyProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data;
}

export async function checkUsernameAvailable(
  username: string,
  excludeUserId?: string,
): Promise<boolean> {
  let query = supabase.from('profiles').select('id').eq('username', username).limit(1);
  if (excludeUserId) {
    query = query.neq('id', excludeUserId);
  }
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data.length === 0;
}

export async function createMyProfile(input: {
  id: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
}): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: input.id,
      username: input.username,
      display_name: input.displayName,
      avatar_path: input.avatarPath,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }
  return data;
}

export async function updateMyProfile(
  userId: string,
  input: {
    username: string;
    displayName: string;
    bio: string;
    avatarPath: string | null;
  },
): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: input.username,
      display_name: input.displayName,
      bio: input.bio,
      avatar_path: input.avatarPath,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }
  return data;
}

export async function uploadAvatarBlob(userId: string, blob: Blob): Promise<string> {
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (error) {
    throw error;
  }
  return path;
}

export async function getAvatarSignedUrl(avatarPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('avatars').createSignedUrl(avatarPath, 3600);
  if (error) {
    throw error;
  }
  return data.signedUrl;
}

export async function deleteAvatarObject(avatarPath: string): Promise<void> {
  const { error } = await supabase.storage.from('avatars').remove([avatarPath]);
  if (error) {
    throw error;
  }
}
