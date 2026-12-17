import { ErpState } from '../types/erp';

export interface SupabaseBackendStatus {
  checking: boolean;
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  missing: string[];
  docsBucket?: string;
  mediaBucket?: string;
  publicConfig?: {
    url: string;
    anonKey: string;
  };
  message: string;
}

export interface StorageDocItem {
  id: string;
  bucket_name: string;
  object_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  entity_type: string;
  uploaded_by_name: string;
  created_at: string;
  signedUrl: string | null;
}

export async function fetchSupabaseStatus(): Promise<SupabaseBackendStatus> {
  try {
    const res = await fetch('/api/supabase/status');
    const data = await res.json();
    return {
      checking: false,
      configured: Boolean(data.configured),
      connected: Boolean(data.connected),
      schemaReady: Boolean(data.schemaReady),
      missing: Array.isArray(data.missing) ? data.missing : [],
      docsBucket: data.docsBucket,
      mediaBucket: data.mediaBucket,
      publicConfig: data.publicConfig,
      message: data.message || 'Không rõ trạng thái Supabase.',
    };
  } catch {
    return {
      checking: false,
      configured: false,
      connected: false,
      schemaReady: false,
      missing: ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
      message: 'Không thể kiểm tra máy chủ Backend (/api/supabase/status).',
    };
  }
}

export async function bootstrapSupabaseProfile(accessToken: string) {
  const res = await fetch('/api/supabase/bootstrap-profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return res.json();
}

export async function fetchSupabaseErpSummary(accessToken: string) {
  const res = await fetch('/api/erp/state', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return res.json();
}

export async function migrateDemoSnapshotToSupabase(
  accessToken: string,
  snapshot: ErpState,
  backupConfirmed: boolean
) {
  const res = await fetch('/api/erp/migrate-demo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ backupConfirmed, snapshot }),
  });
  return res.json();
}

export async function callSupabaseAction(
  accessToken: string,
  endpoint: string,
  body: Record<string, unknown> = {}
) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function listStorageDocuments(accessToken: string): Promise<{ ok: boolean; items?: StorageDocItem[]; error?: string }> {
  const res = await fetch('/api/storage/list', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return res.json();
}

export async function uploadStorageDocument(
  accessToken: string,
  payload: {
    fileName: string;
    mimeType: string;
    base64Data: string;
    bucketType: 'docs' | 'media';
    entityType: string;
    entityId?: string;
  }
) {
  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}
