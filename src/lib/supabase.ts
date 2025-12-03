import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

export const uploadMedia = async (file: Blob): Promise<string | null> => {
  if (!supabase) return null;
  
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  const { data, error } = await supabase.storage
    .from('chat-media')
    .upload(fileName, file);

  if (error) {
    console.error('Upload error:', error);
    return null;
  }

  const { data: { publicUrl } } = supabase.storage
    .from('chat-media')
    .getPublicUrl(fileName);

  return publicUrl;
};
