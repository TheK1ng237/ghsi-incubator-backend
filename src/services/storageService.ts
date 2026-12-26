import crypto from 'crypto';
import path from 'path';
import { config } from '@/config';
import { getSupabaseClient } from '@/config/supabase';
import { ApiError } from '@/middleware/errorHandler';

export interface StorageUploadInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export interface StorageUploadResult {
  url: string;
  filename: string;
  storagePath: string;
  bucket: string;
}

export class SupabaseStorageService {
  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const extension = path.extname(input.originalName).toLowerCase();
    const safeExtension = /^[a-z0-9.]{1,10}$/.test(extension) ? extension : '';
    const filename = `${Date.now()}-${crypto.randomUUID()}${safeExtension}`;
    const month = new Date().toISOString().slice(0, 7);
    const storagePath = `uploads/${month}/${filename}`;

    try {
      const client = getSupabaseClient();
      const bucket = client.storage.from(config.supabaseStorageBucket);
      const { data, error } = await bucket.upload(storagePath, input.buffer, {
        cacheControl: '3600',
        contentType: input.mimeType,
        upsert: false,
      });

      if (error) {
        throw error;
      }

      const { data: publicUrlData } = bucket.getPublicUrl(data.path);
      if (!publicUrlData.publicUrl) {
        throw new Error('Supabase did not return a public URL');
      }

      return {
        url: publicUrlData.publicUrl,
        filename,
        storagePath: data.path,
        bucket: config.supabaseStorageBucket,
      };
    } catch (error) {
      console.error('Supabase storage upload failed:', error);
      throw ApiError.internal('Échec du téléversement vers Supabase');
    }
  }

  async remove(storagePath: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.storage
      .from(config.supabaseStorageBucket)
      .remove([storagePath]);

    if (error) {
      throw error;
    }
  }
}

export const storageService = new SupabaseStorageService();
