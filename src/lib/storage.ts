import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import jwt from 'jsonwebtoken';

export const MAX_MEDICAL_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_MEDICAL_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || 'medical-records';
const LOCAL_PRIVATE_DIR = path.resolve(process.cwd(), '.private_uploads');

let supabaseClient: SupabaseClient | null = null;
let bucketVerified = false;

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseStorageConfigured()) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return supabaseClient;
}

async function ensurePrivateBucket(client: SupabaseClient): Promise<void> {
  if (bucketVerified) return;
  const { data: buckets, error } = await client.storage.listBuckets();
  if (error) {
    throw new Error(`Supabase Storage bucket check failed: ${error.message}`);
  }
  const exists = buckets?.some(b => b.name === BUCKET_NAME);
  if (!exists) {
    const { error: createErr } = await client.storage.createBucket(BUCKET_NAME, {
      public: false,
      fileSizeLimit: MAX_MEDICAL_FILE_SIZE,
      allowedMimeTypes: Array.from(ALLOWED_MEDICAL_MIME_TYPES),
    });
    if (createErr && !createErr.message.toLowerCase().includes('already exists')) {
      throw new Error(`Failed to create private bucket '${BUCKET_NAME}': ${createErr.message}`);
    }
  }
  bucketVerified = true;
}

export function validateMedicalFile(file: { mimetype: string; size: number; originalname: string }): string | null {
  if (!ALLOWED_MEDICAL_MIME_TYPES.has(file.mimetype)) {
    return 'Unsupported file type. Allowed formats: PDF, JPG, JPEG, PNG.';
  }
  if (file.size <= 0) {
    return 'Uploaded file is empty.';
  }
  if (file.size > MAX_MEDICAL_FILE_SIZE) {
    return `File exceeds maximum allowed size of ${MAX_MEDICAL_FILE_SIZE / (1024 * 1024)} MB.`;
  }
  return null;
}

function extFromMime(mimeType: string, originalName: string): string {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg') {
    const lower = originalName.toLowerCase();
    return lower.endsWith('.jpeg') ? 'jpeg' : 'jpg';
  }
  return 'bin';
}

export async function uploadMedicalFile(
  patientId: number,
  file: { buffer: Buffer; mimetype: string; originalname: string }
): Promise<{ storagePath: string; backend: 'supabase' | 'local-private' }> {
  const ext = extFromMime(file.mimetype, file.originalname);
  const storagePath = `patient_${patientId}/${Date.now()}_${crypto.randomUUID()}.${ext}`;

  const client = getSupabaseAdmin();
  if (client) {
    await ensurePrivateBucket(client);
    const { error } = await client.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    return { storagePath, backend: 'supabase' };
  }

  // Private local fallback (never publicly served; only accessible via signed/authenticated endpoints)
  const fullPath = path.resolve(LOCAL_PRIVATE_DIR, storagePath);
  if (!fullPath.startsWith(LOCAL_PRIVATE_DIR)) {
    throw new Error('Invalid storage path');
  }
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, file.buffer);
  return { storagePath, backend: 'local-private' };
}

export async function downloadMedicalFileBuffer(storagePath: string): Promise<Buffer> {
  const client = getSupabaseAdmin();
  if (client) {
    const { data, error } = await client.storage.from(BUCKET_NAME).download(storagePath);
    if (error || !data) {
      throw new Error(`Failed to retrieve file from Supabase Storage: ${error?.message || 'Unknown error'}`);
    }
    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  const fullPath = path.resolve(LOCAL_PRIVATE_DIR, storagePath);
  if (!fullPath.startsWith(LOCAL_PRIVATE_DIR)) {
    throw new Error('Invalid storage path');
  }
  return fs.readFile(fullPath);
}

export async function createSignedMedicalUrl(
  storagePath: string,
  recordId: number,
  mimeType: string,
  originalFileName: string,
  jwtSecret: string,
  expiresInSeconds = 300
): Promise<{ url: string; expiresInSeconds: number }> {
  const client = getSupabaseAdmin();
  if (client) {
    const { data, error } = await client.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, expiresInSeconds);
    if (error || !data?.signedUrl) {
      throw new Error(`Failed to generate signed URL: ${error?.message || 'Unknown error'}`);
    }
    return { url: data.signedUrl, expiresInSeconds };
  }

  const token = jwt.sign(
    { recordId, storagePath, mimeType, originalFileName, purpose: 'medical_file_download' },
    jwtSecret,
    { expiresIn: expiresInSeconds }
  );
  return {
    url: `/api/medical-records/signed-file?token=${encodeURIComponent(token)}`,
    expiresInSeconds,
  };
}

export async function deleteMedicalFile(storagePath: string): Promise<void> {
  const client = getSupabaseAdmin();
  if (client) {
    const { error } = await client.storage.from(BUCKET_NAME).remove([storagePath]);
    if (error) {
      throw new Error(`Failed to delete file from Supabase Storage: ${error.message}`);
    }
    return;
  }

  const fullPath = path.resolve(LOCAL_PRIVATE_DIR, storagePath);
  if (!fullPath.startsWith(LOCAL_PRIVATE_DIR)) return;
  await fs.unlink(fullPath).catch(() => {});
}
