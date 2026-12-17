import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { StatusLabel } from '../../components/ui';
import { formatDateTimeVN } from '../../utils/formulas';

export const SupabaseBackendPanel: React.FC = () => {
  const {
    backendStatus,
    supabaseUser,
    supabaseProfile,
    demoBackupDone,
    storageDocuments,
    refreshBackendStatus,
    backupDemoData,
    signInSupabase,
    signUpSupabase,
    signOutSupabase,
    migrateDemoToSupabase,
    refreshStorageDocuments,
    uploadDocumentToStorage,
  } = useErp();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const [bucketType, setBucketType] = useState<'docs' | 'media'>('docs');
  const [entityType, setEntityType] = useState('export_contract');
  const [uploading, setUploading] = useState(false);
  const storageFileRef = useRef<HTMLInputElement | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthBusy(true);
    try {
      if (authTab === 'login') {
        await signInSupabase(email, password);
      } else {
        await signUpSupabase(email, password, fullName || email.split('@')[0]);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      await migrateDemoToSupabase();
    } finally {
      setMigrating(false);
    }
  };

  const handleStorageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadDocumentToStorage(file, bucketType, entityType);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Truthful Supabase Connection Status Banner */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                backendStatus.connected
                  ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold">
                  Kết nối Backend &amp; Database Supabase
                </h3>
                {backendStatus.checking ? (
                  <StatusLabel text="Đang kiểm tra..." tone="blue" />
                ) : backendStatus.connected ? (
                  <StatusLabel
                    text={
                      backendStatus.schemaReady
                        ? 'Đã kết nối Supabase (Schema sẵn sàng)'
                        : 'Đã kết nối Supabase Auth (Chưa chạy SQL Schema)'
                    }
                    tone={backendStatus.schemaReady ? 'green' : 'amber'}
                  />
                ) : (
                  <StatusLabel text="Chưa kết nối Supabase (Đang chạy Demo cục bộ)" tone="red" />
                )}
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#96AA9E] mt-1">
                {backendStatus.message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshBackendStatus()}
            disabled={backendStatus.checking}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] text-xs font-semibold hover:bg-[#F4F8F0] dark:hover:bg-[#172E23] transition-colors shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${backendStatus.checking ? 'animate-spin' : ''}`} />
            <span>Kiểm tra kết nối Supabase</span>
          </button>
        </div>

        {/* Secure Secret Configuration Instructions when Missing */}
        {!backendStatus.connected && (
          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 space-y-3 text-xs text-amber-950 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-semibold">
                  Chưa đủ cấu hình bảo mật Supabase — Hệ thống giữ nguyên chế độ Demo cục bộ an toàn
                </p>
                <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  Vì lý do bảo mật, hệ thống không nhập khóa bí mật trực tiếp trên giao diện trình duyệt. Vui lòng thiết lập các biến sau trong bảng{' '}
                  <strong>Secrets</strong> của môi trường phát triển (tham khảo <code>.env.example</code>), sau đó bấm{' '}
                  <strong>Kiểm tra kết nối Supabase</strong>:
                </p>
              </div>
            </div>

            {backendStatus.missing.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-6">
                {backendStatus.missing.map((key) => (
                  <code
                    key={key}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0E1C15] border border-amber-300 dark:border-amber-700 font-mono text-[11px] font-semibold"
                  >
                    {key}
                  </code>
                ))}
              </div>
            )}

            <div className="pl-6 text-[11px] text-amber-900/80 dark:text-amber-200/80">
              Sau khi cấu hình Secrets, hãy chạy 2 tệp migration trong Supabase SQL Editor theo thứ tự:{' '}
              <code>supabase/migrations/202701010001_nasani_erp_schema.sql</code> và{' '}
              <code>supabase/migrations/202701010002_rls_rbac_transactions.sql</code>.
            </div>
          </div>
        )}

        {backendStatus.connected && !backendStatus.schemaReady && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-950 dark:text-amber-100">
                Đã kết nối Supabase Auth nhưng chưa khởi tạo bảng ERP
              </p>
              <p className="text-amber-900/85 dark:text-amber-200/85 mt-1">
                Vui lòng chạy <code>supabase/migrations/202701010001_nasani_erp_schema.sql</code> và{' '}
                <code>supabase/migrations/202701010002_rls_rbac_transactions.sql</code> trong Supabase SQL Editor rồi kiểm tra lại.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Supabase Auth + Backup-First Migration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Supabase Auth Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#398D45]" />
              <h4 className="text-sm font-bold">Xác thực Supabase Auth &amp; RBAC Máy chủ</h4>
            </div>
            {supabaseUser ? (
              <StatusLabel text="Đã đăng nhập" tone="green" />
            ) : (
              <StatusLabel text="Chưa đăng nhập" tone="slate" />
            )}
          </div>

          {supabaseUser ? (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Email Supabase:</span>
                  <span className="font-semibold">{supabaseUser.email}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Họ tên hồ sơ:</span>
                  <span className="font-semibold">{supabaseProfile?.fullName || 'Chưa liên kết'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Vai trò máy chủ (RBAC):</span>
                  <span className="font-bold text-[#398D45]">
                    {supabaseProfile?.roleLabel || 'Chờ gán quyền'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOutSupabase()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-[#DC2626] text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất Supabase Auth</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <div className="flex gap-2 p-1 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] w-fit">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    authTab === 'login'
                      ? 'bg-[#103D2C] text-white'
                      : 'text-[#5A6B62] dark:text-[#96AA9E]'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('register')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    authTab === 'register'
                      ? 'bg-[#103D2C] text-white'
                      : 'text-[#5A6B62] dark:text-[#96AA9E]'
                  }`}
                >
                  Đăng ký
                </button>
              </div>

              {authTab === 'register' && (
                <div>
                  <label className="font-semibold block mb-1">Họ và tên</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/40 dark:bg-[#0E1C15]"
                  />
                </div>
              )}
              <div>
                <label className="font-semibold block mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="director@nasani.vn"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/40 dark:bg-[#0E1C15]"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Mật khẩu</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/40 dark:bg-[#0E1C15]"
                />
              </div>

              <button
                type="submit"
                disabled={!backendStatus.connected || authBusy}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#103D2C] text-white font-semibold hover:bg-[#164B35] disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {authBusy
                    ? 'Đang xử lý...'
                    : authTab === 'login'
                    ? 'Đăng nhập Supabase'
                    : 'Đăng ký tài khoản Supabase'}
                </span>
              </button>
              {!backendStatus.connected && (
                <p className="text-[11px] text-[#64748B]">
                  Cần kết nối Supabase hợp lệ trước khi đăng nhập Auth.
                </p>
              )}
            </form>
          )}
        </div>

        {/* Backup-First Migration Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CloudUpload className="w-5 h-5 text-[#D5A43C]" />
              <h4 className="text-sm font-bold">Đồng bộ Dữ liệu Demo lên Supabase</h4>
            </div>
            {demoBackupDone ? (
              <StatusLabel text="Đã sao lưu JSON" tone="green" />
            ) : (
              <StatusLabel text="Chưa sao lưu" tone="amber" />
            )}
          </div>

          <p className="text-xs text-[#64748B] dark:text-[#96AA9E] leading-relaxed">
            Quy trình an toàn bắt buộc: tải bản sao lưu JSON dữ liệu Demo hiện tại trước khi đồng bộ lên PostgreSQL Supabase.{' '}
            <strong>Dữ liệu Demo cục bộ sẽ không bị xóa</strong> sau khi đồng bộ.
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]">
              <div className="flex items-center gap-2">
                {demoBackupDone ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-600" />
                )}
                <span className="font-semibold">Bước 1: Sao lưu dữ liệu Demo (JSON)</span>
              </div>
              <button
                type="button"
                onClick={backupDemoData}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#103D2C] text-white font-semibold hover:bg-[#164B35]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleMigrate()}
              disabled={
                migrating ||
                !demoBackupDone ||
                !backendStatus.connected ||
                !backendStatus.schemaReady ||
                !supabaseUser
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#D5A43C] text-[#103D2C] font-bold hover:brightness-95 disabled:opacity-45"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {migrating ? 'Đang đồng bộ lên Supabase...' : 'Bước 2: Đồng bộ Snapshot lên Supabase'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Supabase Storage (Documents & Images) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#398D45]" />
              <span>Kho Lưu trữ Chứng từ &amp; Hình ảnh (Supabase Storage)</span>
            </h4>
            <p className="text-xs text-[#64748B] dark:text-[#96AA9E] mt-0.5">
              Bucket riêng tư có kiểm soát truy cập theo tổ chức (Signed URL 60 phút, tối đa 10MB/tệp).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bucketType}
              onChange={(e) => setBucketType(e.target.value as 'docs' | 'media')}
              className="text-xs px-2.5 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            >
              <option value="docs">Chứng từ (PDF, Excel, Word, Ảnh)</option>
              <option value="media">Hình ảnh nông sản / Vùng trồng</option>
            </select>

            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="text-xs px-2.5 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            >
              <option value="export_contract">Hồ sơ xuất khẩu</option>
              <option value="qc_inspection">Phiếu kiểm định QC</option>
              <option value="growing_area">Chứng nhận vùng trồng</option>
              <option value="product_media">Ảnh lô hàng / Sản phẩm</option>
              <option value="general">Tài liệu nội bộ</option>
            </select>

            <input
              ref={storageFileRef}
              type="file"
              accept=".pdf,.xlsx,.docx,.csv,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => void handleStorageUpload(e)}
            />

            <button
              type="button"
              onClick={() => storageFileRef.current?.click()}
              disabled={uploading || !backendStatus.connected || !backendStatus.schemaReady || !supabaseUser}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#103D2C] text-white text-xs font-semibold hover:bg-[#164B35] disabled:opacity-45"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Đang tải...' : 'Tải lên Supabase'}</span>
            </button>

            {supabaseUser && backendStatus.connected && (
              <button
                type="button"
                onClick={() => void refreshStorageDocuments()}
                className="p-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
                aria-label="Làm mới danh sách tệp"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {storageDocuments.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#1F382C] text-center text-xs text-[#64748B]">
            {supabaseUser
              ? 'Chưa có tệp nào được tải lên Supabase Storage cho tổ chức hiện tại.'
              : 'Đăng nhập Supabase Auth để xem và tải lên tài liệu / hình ảnh bảo mật.'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E2E8E0] dark:border-[#1F382C]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15] border-b border-[#E2E8E0] dark:border-[#1F382C]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Tên tệp</th>
                  <th className="px-3.5 py-2.5 font-semibold">Nhóm nghiệp vụ</th>
                  <th className="px-3.5 py-2.5 font-semibold">Dung lượng</th>
                  <th className="px-3.5 py-2.5 font-semibold">Người tải</th>
                  <th className="px-3.5 py-2.5 font-semibold">Thời gian</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Liên kết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                {storageDocuments.map((doc) => (
                  <tr key={doc.id}>
                    <td className="px-3.5 py-2.5 font-medium">{doc.file_name}</td>
                    <td className="px-3.5 py-2.5">{doc.entity_type}</td>
                    <td className="px-3.5 py-2.5 tabular-nums">{(doc.size_bytes / 1024).toFixed(1)} KB</td>
                    <td className="px-3.5 py-2.5">{doc.uploaded_by_name}</td>
                    <td className="px-3.5 py-2.5">{formatDateTimeVN(doc.created_at)}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      {doc.signedUrl ? (
                        <a
                          href={doc.signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#398D45] font-semibold hover:underline"
                        >
                          <span>Mở tệp</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[#94A3B8]">Hết hạn</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
