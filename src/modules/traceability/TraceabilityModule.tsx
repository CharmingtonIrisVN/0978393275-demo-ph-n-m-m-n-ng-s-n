import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Eye,
  GitBranch,
  Lock,
  QrCode,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { QrCodeWidget } from '../../components/QrCodeWidget';
import { formatDateVN, formatNumber } from '../../utils/formulas';

export const TraceabilityModule: React.FC<{ initialCode?: string }> = ({ initialCode }) => {
  const { state, toggleLotRecall, showToast } = useErp();
  const [searchCode, setSearchCode] = useState(
    initialCode || state.inventoryLots[0]?.traceCode || 'NASANI-TRACE-2027-000001'
  );
  const [publicPreviewMode, setPublicPreviewMode] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const selectedLot = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return (
      state.inventoryLots.find(
        (l) => l.traceCode.toLowerCase() === q || l.lotCode.toLowerCase() === q
      ) ||
      state.inventoryLots.find(
        (l) => l.traceCode.toLowerCase().includes(q) || l.lotCode.toLowerCase().includes(q)
      ) ||
      state.inventoryLots[0]
    );
  }, [state.inventoryLots, searchCode]);

  const lineageData = useMemo(() => {
    if (!selectedLot) return null;
    const product = state.products.find((p) => p.id === selectedLot.productId);
    const growingArea = state.growingAreas.find((g) => g.id === selectedLot.growingAreaId);
    const supplier = state.suppliers.find((s) => s.id === selectedLot.supplierId);
    const po = state.purchaseOrders.find((p) => p.id === selectedLot.purchaseOrderId);
    const qc = state.qualityInspections.find((q) => q.lotId === selectedLot.id);
    const prodOrder = state.productionOrders.find((p) => p.id === selectedLot.productionOrderId);
    const pkgOrder = state.packagingOrders.find((p) => p.lotId === selectedLot.id);
    const warehouse = state.warehouses.find((w) => w.id === selectedLot.warehouseId);

    // Reverse trace: parent lots
    const parentLots = selectedLot.parentLotIds
      .map((pid) => state.inventoryLots.find((l) => l.id === pid))
      .filter(Boolean);

    // Forward trace: child lots + linked sales orders + customers
    const childLots = state.inventoryLots.filter((l) => l.parentLotIds.includes(selectedLot.id));
    const relatedOrders = state.salesOrders.filter((so) =>
      so.items.some((it) => it.lotId === selectedLot.id)
    );

    const timeline = [
      {
        step: '1. Vùng trồng',
        date: growingArea?.createdAt ? formatDateVN(growingArea.createdAt) : 'Theo mùa vụ',
        detail: `${growingArea?.name || 'Vùng nguyên liệu liên kết'} (${growingArea?.province || ''}) · Mã nội bộ: ${growingArea?.internalCode || '—'}${growingArea?.officialPucCode ? ` · PUC: ${growingArea.officialPucCode}` : ''}`,
      },
      {
        step: '2. Thu hoạch & Thu mua',
        date: formatDateVN(po?.dateTime || selectedLot.receivedDate),
        detail: `Tiếp nhận từ ${publicPreviewMode ? 'Nhà vườn liên kết đạt chuẩn' : supplier?.name || 'Nhà cung cấp'}${po && !publicPreviewMode ? ` · Phiếu ${po.code}` : ''}`,
      },
      {
        step: '3. Kiểm định chất lượng QC',
        date: formatDateVN(qc?.inspectedAt || selectedLot.receivedDate),
        detail: `Kết quả: ${selectedLot.qcStatus}${qc ? ` · ${qc.brixOrRipeness}` : ''}`,
      },
      {
        step: '4. Sơ chế / Chế biến',
        date: prodOrder ? formatDateVN(prodOrder.date) : formatDateVN(selectedLot.productionDate || selectedLot.receivedDate),
        detail: prodOrder
          ? `${prodOrder.facility} · ${prodOrder.lineName} (Nguồn từ ${parentLots.map((p) => p?.lotCode).join(', ') || 'Lô gốc'})`
          : 'Phân loại tươi tại kho sơ chế',
      },
      {
        step: '5. Đóng gói & Lưu kho',
        date: formatDateVN(pkgOrder?.packagingDate || selectedLot.packagingDate || selectedLot.receivedDate),
        detail: `${pkgOrder?.specName || product?.packagingSpec} · Lưu trữ: ${warehouse?.name || ''}`,
      },
      {
        step: '6. Phân phối',
        date: relatedOrders[0] ? formatDateVN(relatedOrders[0].orderDate) : 'Sẵn sàng xuất kho',
        detail: relatedOrders.length
          ? publicPreviewMode
            ? `Đã phân phối qua ${relatedOrders.length} đơn hàng kiểm soát chuỗi cung ứng`
            : relatedOrders
                .map((so) => `${so.code} (${state.customers.find((c) => c.id === so.customerId)?.name || ''})`)
                .join(' · ')
          : 'Đang lưu tại kho đạt chuẩn sẵn sàng phân phối',
      },
    ];

    return {
      product,
      growingArea,
      supplier,
      po,
      qc,
      prodOrder,
      pkgOrder,
      warehouse,
      parentLots,
      childLots,
      relatedOrders,
      timeline,
    };
  }, [selectedLot, state, publicPreviewMode]);

  const startCameraScan = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('warning', 'Trình duyệt không hỗ trợ camera hoặc chưa cấp quyền', 'Vui lòng nhập hoặc chọn mã truy xuất trực tiếp bên dưới.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      const win = window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> } };
      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
        const interval = setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const raw = codes[0].rawValue;
              const extracted = raw.includes('/trace/') ? raw.split('/trace/').pop() || raw : raw;
              setSearchCode(extracted);
              stream.getTracks().forEach((t) => t.stop());
              setCameraActive(false);
              clearInterval(interval);
              showToast('success', 'Đã quét mã QR thành công', extracted);
            }
          } catch {
            // ignore detection frame error
          }
        }, 600);
      } else {
        showToast('info', 'Camera đã bật', 'Trình duyệt không hỗ trợ BarcodeDetector tự động — bạn có thể nhập mã hoặc tải ảnh QR.');
      }
    } catch {
      showToast('warning', 'Không thể mở camera', 'Vui lòng cấp quyền camera hoặc nhập mã NASANI-TRACE-2027-...');
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
    }
    setCameraActive(false);
  };

  const publicUrl = `${window.location.origin}/#/trace/${selectedLot?.traceCode || ''}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Truy xuất Nguồn gốc QR Code Hai chiều (NASANI TRACE)"
        subtitle="Truy xuất ngược từ thành phẩm về vùng trồng gốc và truy xuất xuôi từ lô nguyên liệu đến khách hàng."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPublicPreviewMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border ${
                publicPreviewMode
                  ? 'bg-[#103D2C] text-white border-[#103D2C]'
                  : 'border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{publicPreviewMode ? 'Đang xem Trang Công khai (Ẩn giá/nợ)' : 'Xem thử Trang Công khai'}</span>
            </button>
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCameraScan}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{cameraActive ? 'Tắt Camera' : 'Quét QR qua Camera'}</span>
            </button>
          </div>
        }
      />

      {/* Search & Quick Selector */}
      <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Nhập mã truy xuất (VD: NASANI-TRACE-2027-000001 hoặc LOT-2027-0021)..."
            className="w-full pl-9 pr-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
          />
        </div>
        <select
          value={selectedLot?.traceCode || ''}
          onChange={(e) => setSearchCode(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15] font-mono"
        >
          {state.inventoryLots.slice(0, 35).map((l) => (
            <option key={l.id} value={l.traceCode}>
              {l.lotCode} · {l.traceCode} {l.parentLotIds.length ? '(Thành phẩm sơ chế)' : ''}
            </option>
          ))}
        </select>
      </div>

      {cameraActive && (
        <div className="rounded-xl bg-black overflow-hidden max-w-md mx-auto">
          <video ref={videoRef} className="w-full h-64 object-cover" muted playsInline />
        </div>
      )}

      {selectedLot && lineageData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Real QR Code Card */}
          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5 flex flex-col items-center text-center space-y-4">
            <QrCodeWidget
              value={publicUrl}
              size={180}
              title={lineageData.product?.nameVi}
              subtitle={`Lô: ${selectedLot.lotCode} · ${selectedLot.traceCode}`}
            />

            {selectedLot.recalled && (
              <div className="w-full p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-[#DC2626] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Lô hàng đang bị đánh dấu kiểm tra / thu hồi: {selectedLot.recallReason}</span>
              </div>
            )}

            {!publicPreviewMode && (
              <button
                type="button"
                onClick={() =>
                  toggleLotRecall(
                    selectedLot.id,
                    !selectedLot.recalled,
                    'Đánh dấu kiểm tra chất lượng khẩn cấp'
                  )
                }
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedLot.recalled
                    ? 'border-[#16A34A] text-[#16A34A]'
                    : 'border-[#DC2626] text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30'
                }`}
              >
                {selectedLot.recalled ? 'Gỡ đánh dấu thu hồi lô' : 'Đánh dấu lô cần kiểm tra / thu hồi'}
              </button>
            )}

            {publicPreviewMode && (
              <div className="w-full p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] text-[11px] text-[#64748B] flex items-center gap-2 text-left">
                <Lock className="w-4 h-4 shrink-0 text-[#398D45]" />
                <span>Trang công khai bảo mật: Giá thu mua, giá vốn, công nợ và thông tin cá nhân nội bộ đã được ẩn.</span>
              </div>
            )}
          </div>

          {/* Right: Full Traceability Timeline + Reverse & Forward Lineage */}
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8E0] dark:border-[#1F382C]">
                <div>
                  <div className="font-mono text-xs font-bold text-[#398D45]">{selectedLot.traceCode}</div>
                  <h2 className="text-lg font-bold mt-0.5">{lineageData.product?.nameVi}</h2>
                </div>
                <StatusLabel
                  text={selectedLot.recalled ? 'Đang thu hồi' : `QC: ${selectedLot.qcStatus}`}
                  tone={selectedLot.recalled ? 'red' : inferStatusTone(selectedLot.qcStatus)}
                />
              </div>

              <div className="mt-4 space-y-4">
                {lineageData.timeline.map((step) => (
                  <div key={step.step} className="flex items-start gap-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#398D45] mt-1.5 shrink-0" />
                    <div className="flex-1 pb-3 border-b border-[#E2E8E0]/60 dark:border-[#1F382C]/60 last:border-b-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#103D2C] dark:text-[#8BC34A]">{step.step}</span>
                        <span className="text-[11px] text-[#64748B] tabular-nums">{step.date}</span>
                      </div>
                      <p className="text-xs mt-1">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reverse & Forward Traceability Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-4">
                <h4 className="text-xs font-bold flex items-center gap-1.5 mb-2">
                  <GitBranch className="w-3.5 h-3.5 text-[#398D45]" />
                  <span>Truy xuất ngược (Lô nguyên liệu gốc)</span>
                </h4>
                {lineageData.parentLots.length === 0 ? (
                  <p className="text-xs text-[#64748B]">Đây là lô nguyên liệu tiếp nhận trực tiếp từ vùng trồng {lineageData.growingArea?.internalCode}.</p>
                ) : (
                  <div className="space-y-1.5">
                    {lineageData.parentLots.map((pl) => (
                      <button
                        key={pl!.id}
                        type="button"
                        onClick={() => setSearchCode(pl!.traceCode)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] text-xs font-mono hover:underline"
                      >
                        ← {pl!.lotCode} ({pl!.traceCode})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-4">
                <h4 className="text-xs font-bold flex items-center gap-1.5 mb-2">
                  <QrCode className="w-3.5 h-3.5 text-[#D5A43C]" />
                  <span>Truy xuất xuôi (Thành phẩm & Đơn hàng)</span>
                </h4>
                <div className="space-y-1.5 text-xs">
                  {lineageData.childLots.map((cl) => (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => setSearchCode(cl.traceCode)}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] font-mono hover:underline"
                    >
                      → Lô con: {cl.lotCode} ({formatNumber(cl.onHandKg)} kg)
                    </button>
                  ))}
                  {!publicPreviewMode &&
                    lineageData.relatedOrders.map((so) => (
                      <div key={so.id} className="px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C]">
                        Đơn {so.code} · {state.customers.find((c) => c.id === so.customerId)?.name}
                      </div>
                    ))}
                  {lineageData.childLots.length === 0 && lineageData.relatedOrders.length === 0 && (
                    <p className="text-[#64748B]">Chưa phát sinh lô tách hoặc đơn xuất bán từ lô này.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
