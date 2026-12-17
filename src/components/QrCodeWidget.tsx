import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';

export const QrCodeWidget: React.FC<{
  value: string;
  size?: number;
  title?: string;
  subtitle?: string;
  allowActions?: boolean;
}> = ({ value, size = 168, title, subtitle, allowActions = true }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#103D2C',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${value.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="inline-flex flex-col items-center gap-2 p-4 rounded-xl bg-white border border-[#E2E8E0] text-[#172B21]">
      {title && <div className="text-xs font-bold text-[#103D2C] text-center">{title}</div>}
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR truy xuất ${value}`}
          width={size}
          height={size}
          className="rounded-lg border border-[#E2E8E0]"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="flex items-center justify-center rounded-lg bg-[#F4F8F0] text-xs text-[#64748B]"
        >
          Đang tạo QR...
        </div>
      )}
      <div className="text-[11px] font-mono font-semibold text-[#172B21] text-center break-all">
        {value}
      </div>
      {subtitle && <div className="text-[11px] text-[#64748B] text-center">{subtitle}</div>}
      {allowActions && (
        <div className="flex items-center gap-2 pt-1 no-print">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải PNG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E2E8E0] text-[#172B21] hover:bg-[#F4F8F0] transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In tem</span>
          </button>
        </div>
      )}
    </div>
  );
};
