import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Cpu,
  Play,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import {
  calcAvailableStock,
  calcLotCosting,
  formatDateTimeVN,
  formatDateVN,
  formatNumber,
  formatVND,
} from '../../utils/formulas';
import { PageHeader, StatusLabel } from '../../components/ui';
import { BarComparisonChart, HorizontalMetricBars } from '../../components/Charts';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  mode?: 'gemini' | 'simulation' | 'error';
  timestamp: string;
}

const SAMPLE_PROMPTS = [
  'Hôm nay thu mua bao nhiêu tấn?',
  'Lô nào có tỷ lệ hao hụt sản xuất cao nhất?',
  'Khách hàng nào đang quá hạn công nợ hoặc còn dư nợ cao?',
  'Sản phẩm nào đang có biên lợi nhuận gộp cao nhất?',
  'Lô hàng nào sắp hết hạn hoặc đang chờ kiểm tra QC?',
  'Hãy viết bài giới thiệu Sầu riêng Ri6 xuất khẩu chuẩn VietGAP.',
  'Tóm tắt doanh thu, chi phí và tình hình tồn kho hiện tại.',
  'Dịch thông báo giao hàng lô Sầu riêng Ri6 sang tiếng Anh.',
];

function buildErpContextSummary(state: ReturnType<typeof useErp>['state']): string {
  const totalPurchasedKg = state.purchaseOrders
    .filter((p) => p.status !== 'Đã hủy')
    .reduce((s, p) => s + p.items.reduce((is, i) => is + i.netKg, 0), 0);
  const totalPurchaseVnd = state.purchaseOrders
    .filter((p) => p.status !== 'Đã hủy')
    .reduce((s, p) => s + p.payableTotalVnd, 0);
  const totalOnHandKg = state.inventoryLots.reduce((s, l) => s + l.onHandKg, 0);
  const totalAvailableKg = state.inventoryLots.reduce(
    (s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
    0
  );
  const qcPendingCount = state.inventoryLots.filter(
    (l) => l.qcStatus === 'Chờ kiểm tra' || l.qcStatus === 'Đang kiểm tra'
  ).length;
  const totalRevenueVnd = state.salesOrders
    .filter((o) => o.status !== 'Đã hủy')
    .reduce((s, o) => s + o.grandTotalVnd, 0);
  const totalArVnd = state.salesOrders
    .filter((o) => o.status !== 'Đã hủy')
    .reduce((s, o) => s + o.debtAmountVnd, 0);
  const totalApVnd = state.purchaseOrders
    .filter((p) => p.status !== 'Đã hủy')
    .reduce((s, p) => s + p.debtAmountVnd, 0);

  return [
    `Doanh nghiệp: ${state.organization.name}`,
    `Số vùng trồng: ${state.growingAreas.length} | Nhà cung cấp: ${state.suppliers.length}`,
    `Tổng thu mua: ${formatNumber(totalPurchasedKg)} kg (${formatVND(totalPurchaseVnd)}) trên ${state.purchaseOrders.length} phiếu`,
    `Tổng tồn kho thực tế: ${formatNumber(totalOnHandKg)} kg | Khả dụng xuất: ${formatNumber(totalAvailableKg)} kg | Lô chờ QC: ${qcPendingCount}`,
    `Tổng doanh thu đơn hàng: ${formatVND(totalRevenueVnd)} (${state.salesOrders.length} đơn)`,
    `Công nợ phải thu (AR): ${formatVND(totalArVnd)} | Công nợ phải trả (AP): ${formatVND(totalApVnd)}`,
  ].join('\n');
}

function runSimulationAnswer(
  prompt: string,
  state: ReturnType<typeof useErp>['state'],
  lang: 'vi' | 'en'
): string {
  const q = prompt.toLowerCase();

  if (q.includes('thu mua') || q.includes('tấn') || q.includes('purchase')) {
    const validPos = state.purchaseOrders.filter((p) => p.status !== 'Đã hủy');
    const latestDate = validPos[0]?.dateTime.slice(0, 10) || '2026-12-16';
    const recentPos = validPos.filter((p) => p.dateTime.startsWith(latestDate));
    const recentKg = recentPos.reduce((s, p) => s + p.items.reduce((is, i) => is + i.netKg, 0), 0);
    const totalKg = validPos.reduce((s, p) => s + p.items.reduce((is, i) => is + i.netKg, 0), 0);
    const totalVnd = validPos.reduce((s, p) => s + p.payableTotalVnd, 0);

    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Thống kê thu mua trực tiếp từ hệ thống:`,
      `• Ngày gần nhất (${formatDateVN(latestDate)}): ${recentPos.length} phiếu · ${(recentKg / 1000).toFixed(2)} tấn (${formatNumber(recentKg)} kg).`,
      `• Lũy kế toàn kỳ (${validPos.length} phiếu hợp lệ): ${(totalKg / 1000).toFixed(2)} tấn (${formatNumber(totalKg)} kg), tổng giá trị ${formatVND(totalVnd)}.`,
      `• Chi tiết top 3 phiếu mới nhất: ${validPos
        .slice(0, 3)
        .map((p) => `${p.code} (${formatNumber(p.items.reduce((s, i) => s + i.netKg, 0))} kg)`)
        .join(', ')}.`,
    ].join('\n');
  }

  if (q.includes('hao hụt') || q.includes('loss') || q.includes('sơ chế')) {
    const sorted = [...state.productionOrders].sort((a, b) => b.lossRatePct - a.lossRatePct);
    const top3 = sorted.slice(0, 3);
    const avgLoss =
      sorted.length > 0
        ? (sorted.reduce((s, p) => s + p.lossRatePct, 0) / sorted.length).toFixed(2)
        : '0';

    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Phân tích hao hụt sản xuất (${sorted.length} lệnh sơ chế):`,
      `• Tỷ lệ hao hụt trung bình toàn xưởng: ${avgLoss}%.`,
      ...top3.map((p, idx) => {
        const prd = state.products.find((pr) => pr.id === p.outputProductId);
        return `${idx + 1}. Lệnh ${p.code} (${prd?.nameVi || p.lineName}): hao hụt ${p.lossRatePct}% (${formatNumber(p.lossKg)} kg / ${formatNumber(p.totalInputKg)} kg đầu vào).`;
      }),
      `• Khuyến nghị: Kiểm tra lại khâu phân cỡ và nhiệt độ bảo quản trước khi đưa vào dây chuyền đối với các lệnh vượt ngưỡng 8%.`,
    ].join('\n');
  }

  if (q.includes('công nợ') || q.includes('quá hạn') || q.includes('nợ') || q.includes('debt')) {
    const debtByCustomer = state.customers
      .map((c) => {
        const orders = state.salesOrders.filter((o) => o.customerId === c.id && o.status !== 'Đã hủy');
        const debt = orders.reduce((s, o) => s + o.debtAmountVnd, 0);
        return { customer: c, debt, orderCount: orders.length };
      })
      .filter((x) => x.debt > 0)
      .sort((a, b) => b.debt - a.debt);

    const totalDebt = debtByCustomer.reduce((s, x) => s + x.debt, 0);
    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Báo cáo Công nợ phải thu (AR):`,
      `• Tổng dư nợ hiện tại: ${formatVND(totalDebt)} trên ${debtByCustomer.length} khách hàng/đại lý.`,
      `• Top 5 khách hàng dư nợ cao nhất cần nhắc thanh toán:`,
      ...debtByCustomer
        .slice(0, 5)
        .map(
          (x, i) =>
            `${i + 1}. ${x.customer.name} (${x.customer.group}): ${formatVND(x.debt)} (${x.orderCount} đơn)`
        ),
    ].join('\n');
  }

  if (q.includes('biên lợi nhuận') || q.includes('lợi nhuận') || q.includes('margin') || q.includes('profit')) {
    const ranked = state.lotCosts
      .map((c) => {
        const lot = state.inventoryLots.find((l) => l.id === c.lotId);
        const prd = state.products.find((p) => p.id === lot?.productId);
        const calc = calcLotCosting(c);
        return { lot, prd, calc };
      })
      .sort((a, b) => b.calc.grossMarginPct - a.calc.grossMarginPct);

    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Top lô & sản phẩm có biên lợi nhuận gộp cao nhất (chỉ tính trên sản lượng đã bán):`,
      ...ranked.slice(0, 4).map(
        (r, i) =>
          `${i + 1}. ${r.prd?.nameVi || r.lot?.lotCode}: Biên gộp ${r.calc.grossMarginPct.toFixed(1)}% · Lãi gộp ${formatVND(r.calc.grossProfitVnd)} · Giá vốn/kg ${formatVND(r.calc.unitCostPerKg)}.`
      ),
    ].join('\n');
  }

  if (q.includes('hết hạn') || q.includes('qc') || q.includes('kiểm tra') || q.includes('cảnh báo')) {
    const pendingQc = state.inventoryLots.filter(
      (l) => l.qcStatus === 'Chờ kiểm tra' || l.qcStatus === 'Đang kiểm tra'
    );
    const quarantined = state.inventoryLots.filter(
      (l) => l.qcStatus === 'Cách ly' || l.qcStatus === 'Không đạt' || l.recalled
    );
    const nearExpiry = [...state.inventoryLots]
      .filter((l) => l.expiryDate && l.onHandKg > 0)
      .sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || ''))
      .slice(0, 4);

    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Cảnh báo tồn kho & chất lượng QC:`,
      `• Lô đang chờ kiểm tra QC: ${pendingQc.length} lô (${pendingQc.slice(0, 3).map((l) => l.lotCode).join(', ') || 'Không có'}).`,
      `• Lô cách ly / không đạt / thu hồi: ${quarantined.length} lô (đã tự động khóa xuất kho).`,
      `• 4 lô cần ưu tiên xuất FEFO theo hạn dùng gần nhất:`,
      ...nearExpiry.map((l) => {
        const prd = state.products.find((p) => p.id === l.productId);
        return `- ${l.lotCode} (${prd?.nameVi || 'Nông sản'}): HSD ${formatDateVN(l.expiryDate)} · Tồn ${formatNumber(l.onHandKg)} kg`;
      }),
    ].join('\n');
  }

  if (q.includes('viết bài') || q.includes('giới thiệu') || q.includes('content') || q.includes('marketing')) {
    const durian = state.products.find((p) => p.nameVi.toLowerCase().includes('sầu riêng')) || state.products[0];
    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] Gợi ý nội dung giới thiệu sản phẩm thương mại:`,
      `Tiêu đề: ${durian?.nameVi || 'Sầu riêng Ri6 Loại A'} – Chuẩn Xuất Khẩu, Truy Xuất Từng Lô Bằng Mã QR`,
      `• Nguồn gốc minh bạch: Thu hoạch tại vùng nguyên liệu ${durian?.origin || 'Tiền Giang & Đắk Lắk'} với nhật ký canh tác kiểm soát chặt chẽ.`,
      `• Chất lượng đồng nhất: Kiểm định QC nghiêm ngặt theo từng lô, bảo quản chuỗi lạnh 12°C–14°C giữ trọn vị ngọt béo tự nhiên.`,
      `• Giá bán tham khảo: Bán sỉ ${formatVND(durian?.wholesalePriceVnd || 98000)}/kg · Giá xuất khẩu ${durian?.exportPriceUsd || 5.2} USD/kg.`,
      `• Liên hệ đặt hàng B2B & đại lý qua Website công khai NASANI để nhận báo giá trong ngày.`,
    ].join('\n');
  }

  if (q.includes('dịch') || q.includes('translate') || q.includes('tiếng anh') || lang === 'en') {
    return [
      `[AI SIMULATION – DỮ LIỆU DEMO] English Translation Draft:`,
      `"Dispatch Notice: Lot RI6-202612-001 (Ri6 Durian Grade A) has passed QC inspection and been dispatched from Binh Duong Cold Storage under 13°C controlled temperature. Full QR traceability is available via NASANI TRACE."`,
    ].join('\n');
  }

  const totalRev = state.salesOrders.filter((o) => o.status !== 'Đã hủy').reduce((s, o) => s + o.grandTotalVnd, 0);
  const totalExp = state.payments.filter((p) => p.direction === 'Chi').reduce((s, p) => s + p.amountVnd, 0);
  const totalOnHand = state.inventoryLots.reduce((s, l) => s + l.onHandKg, 0);

  return [
    `[AI SIMULATION – DỮ LIỆU DEMO] Tổng hợp nhanh tình hình doanh nghiệp (${state.organization.name}):`,
    `• Doanh thu đơn hàng ghi nhận: ${formatVND(totalRev)} (${state.salesOrders.length} đơn hàng).`,
    `• Tổng chi thu mua & vận hành đã thanh toán: ${formatVND(totalExp)}.`,
    `• Tổng tồn kho hiện tại: ${formatNumber(totalOnHand)} kg across ${state.warehouses.length} kho.`,
    `• Gợi ý: Bạn có thể chọn các câu hỏi mẫu bên cạnh để phân tích sâu theo thu mua, hao hụt sản xuất, công nợ quá hạn hoặc biên lợi nhuận từng lô.`,
  ].join('\n');
}

function useAiChatController() {
  const { state, lang } = useErp();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      mode: 'simulation',
      text:
        lang === 'en'
          ? 'Hello! I am NASANI AGRI AI. Ask me about today’s procurement tonnage, production loss, overdue receivables, lot margins, or QR alerts.'
          : 'Xin chào! Tôi là NASANI AGRI AI. Bạn có thể hỏi về sản lượng thu mua, lô hao hụt cao, công nợ quá hạn, biên lợi nhuận gộp hoặc nhờ soạn nội dung sản phẩm.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const contextSummary = buildErpContextSummary(state);
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: clean, contextSummary, lang }),
      });

      const data = await res.json();
      if (data?.mode === 'gemini' && data?.text) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            mode: 'gemini',
            text: data.text,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else if (data?.mode === 'simulation' || data?.configured === false) {
        const simText = runSimulationAnswer(clean, state, lang);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            mode: 'simulation',
            text: simText,
            timestamp: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            mode: 'error',
            text: `Lỗi kết nối Gemini API: ${data?.error || res.statusText}`,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      const simText = runSimulationAnswer(clean, state, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          mode: 'simulation',
          text: simText,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return { messages, loading, sendMessage };
}

export const AiAssistantView: React.FC<{ subView: 'ai-assistant' | 'ai-analytics' }> = ({ subView }) => {
  const { state } = useErp();
  const { messages, loading, sendMessage } = useAiChatController();
  const [input, setInput] = useState('');

  const analytics = useMemo(() => {
    const productRevenue = state.products
      .map((p) => {
        const rev = state.salesOrders
          .filter((o) => o.status !== 'Đã hủy')
          .reduce(
            (s, o) => s + o.items.filter((i) => i.productId === p.id).reduce((is, i) => is + i.lineTotalVnd, 0),
            0
          );
        return { label: p.nameVi.slice(0, 22), value: rev };
      })
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const lossByLine = state.productionOrders.slice(0, 8).map((p) => ({
      label: p.code.slice(-6),
      value: Number(p.yieldPct.toFixed(1)),
      secondaryValue: Number(p.lossRatePct.toFixed(1)),
    }));

    const topDebtors = state.customers
      .map((c) => ({
        label: c.name.slice(0, 22),
        value: state.salesOrders
          .filter((o) => o.customerId === c.id && o.status !== 'Đã hủy')
          .reduce((s, o) => s + o.debtAmountVnd, 0),
        color: '#D5A43C',
      }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const pendingQcCount = state.inventoryLots.filter(
      (l) => l.qcStatus === 'Chờ kiểm tra' || l.qcStatus === 'Đang kiểm tra'
    ).length;

    return { productRevenue, lossByLine, topDebtors, pendingQcCount };
  }, [state]);

  if (subView === 'ai-analytics') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="NASANI Agri AI Analytics"
          subtitle="Phân tích thông minh dựa trên dữ liệu thu mua, hao hụt sơ chế, biên lợi nhuận và rủi ro công nợ."
        />

        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
          <span>
            Chế độ hiển thị phân tích tính toán trực tiếp trên dữ liệu ERP hiện tại. Khi cấu hình GEMINI_API_KEY phía server, trợ lý AI sẽ phân tích sâu bằng ngôn ngữ tự nhiên qua API.
          </span>
          <StatusLabel text="AI SIMULATION – DỮ LIỆU DEMO" tone="amber" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <p className="text-xs text-[#64748B]">Dự báo nhu cầu thu mua 7 ngày tới (Ước tính)</p>
            <p className="text-2xl font-bold text-[#103D2C] dark:text-[#ECF3EE] mt-2 tabular-nums">
              {formatNumber(
                state.harvestPlans
                  .filter((h) => h.status !== 'Đã thu hoạch')
                  .reduce((s, h) => s + h.estimatedKg, 0)
              )}{' '}
              kg
            </p>
            <p className="text-xs text-[#64748B] mt-1">Tổng hợp từ kế hoạch thu hoạch đang chờ</p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <p className="text-xs text-[#64748B]">Lô cần ưu tiên kiểm định QC ngay</p>
            <p className="text-2xl font-bold text-[#D97706] mt-2 tabular-nums">
              {analytics.pendingQcCount} lô
            </p>
            <p className="text-xs text-[#64748B] mt-1">Đang bị khóa xuất bán cho tới khi QC Đạt</p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <p className="text-xs text-[#64748B]">Số cơ hội CRM đang đàm phán / báo giá</p>
            <p className="text-2xl font-bold text-[#398D45] mt-2 tabular-nums">
              {
                state.crmLeads.filter(
                  (l) => l.stage === 'Đã gửi báo giá' || l.stage === 'Đang đàm phán'
                ).length
              }{' '}
              lead
            </p>
            <p className="text-xs text-[#64748B] mt-1">Tiềm năng chuyển đổi thành đơn hàng tuần này</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <BarComparisonChart
            title="Hiệu suất thành phẩm vs Tỷ lệ hao hụt (%)"
            subtitle="Theo 8 lệnh sơ chế gần nhất"
            data={analytics.lossByLine}
            primaryLabel="Thành phẩm (%)"
            secondaryLabel="Hao hụt (%)"
            valueFormatter={(v) => `${v}%`}
          />
          <HorizontalMetricBars
            title="Top Nông sản đóng góp doanh thu"
            items={analytics.productRevenue}
            valueFormatter={(v) => formatVND(v)}
          />
        </div>

        <HorizontalMetricBars
          title="Cảnh báo khách hàng dư nợ công nợ cao"
          items={analytics.topDebtors}
          valueFormatter={(v) => formatVND(v)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="NASANI Agri AI Assistant"
        subtitle="Hỏi đáp số liệu thu mua, tồn kho, hao hụt, công nợ, gợi ý báo giá và soạn thảo nội dung."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chat Column */}
        <div className="lg:col-span-8 flex flex-col rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden min-h-[540px] max-h-[680px]">
          <div className="px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between gap-2 bg-[#F4F8F0]/70 dark:bg-[#0E1C15]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#103D2C] text-[#D5A43C] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold">NASANI Agri AI Analyst</div>
                <div className="text-[11px] text-[#64748B]">
                  Phân tích trên số liệu ERP đang lưu trong phiên làm việc
                </div>
              </div>
            </div>
            <StatusLabel
              text={
                messages[messages.length - 1]?.mode === 'gemini'
                  ? 'Gemini Live API'
                  : 'AI SIMULATION – DỮ LIỆU DEMO'
              }
              tone={messages[messages.length - 1]?.mode === 'gemini' ? 'green' : 'amber'}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-[#103D2C] text-white'
                      : m.mode === 'error'
                      ? 'bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                      : 'bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-[#172B21] dark:text-[#ECF3EE]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-[#64748B] flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 animate-spin" />
                <span>Đang phân tích dữ liệu ERP...</span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
              setInput('');
            }}
            className="p-3.5 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center gap-2 bg-white dark:bg-[#12231B]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Đặt câu hỏi về thu mua, tồn kho, hao hụt, công nợ hoặc nội dung..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15] focus:outline-none focus:ring-2 focus:ring-[#398D45]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#103D2C] text-white hover:bg-[#164B35] disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span>Gửi</span>
            </button>
          </form>
        </div>

        {/* Sample Prompts */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D5A43C]" />
              <span>Câu hỏi gợi ý nhanh</span>
            </h3>
            <div className="space-y-2">
              {SAMPLE_PROMPTS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => sendMessage(sp)}
                  className="w-full text-left px-3 py-2.5 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] text-xs hover:bg-[#F4F8F0] dark:hover:bg-[#172E23] transition-colors"
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-xs text-[#64748B] space-y-1.5">
            <p className="font-semibold text-[#172B21] dark:text-[#ECF3EE]">Cơ chế bảo mật API Key</p>
            <p>
              GEMINI_API_KEY được quản lý qua biến môi trường phía server (Node/Express) và không bao giờ lưu hay lộ trong mã nguồn trình duyệt.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AiFloatingDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { messages, loading, sendMessage } = useAiChatController();
  const [input, setInput] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 no-print" role="dialog" aria-modal="true">
      <div className="w-full max-w-md h-full bg-white dark:bg-[#12231B] border-l border-[#E2E8E0] dark:border-[#1F382C] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between bg-[#103D2C] text-white">
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-[#D5A43C]" />
            <div>
              <div className="text-sm font-bold">NASANI Agri AI</div>
              <div className="text-[11px] text-white/70">Trợ lý phân tích số liệu ERP</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Đóng Agri AI"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-200">
          Nếu server chưa cấu hình GEMINI_API_KEY, trợ lý tự chuyển sang chế độ AI SIMULATION – DỮ LIỆU DEMO.
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-[#103D2C] text-white'
                    : 'bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && <p className="text-xs text-[#64748B]">Đang xử lý...</p>}
        </div>

        <div className="px-4 py-2 border-t border-[#E2E8E0] dark:border-[#1F382C] flex gap-1.5 overflow-x-auto">
          {SAMPLE_PROMPTS.slice(0, 3).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="px-2.5 py-1 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] text-[11px] whitespace-nowrap hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
            setInput('');
          }}
          className="p-3 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập câu hỏi nhanh..."
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2 rounded-lg bg-[#103D2C] text-white disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export const AutomationCenterView: React.FC = () => {
  const { state, toggleAutomationRule, runAutomationCheck } = useErp();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trung tâm Tự động hóa (Automation Rules)"
        subtitle="Thiết lập quy tắc cảnh báo IF-THEN về tồn kho, QC, hạn sử dụng, hao hụt sản xuất và công nợ."
        actions={
          <button
            type="button"
            onClick={() => runAutomationCheck()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
          >
            <Play className="w-4 h-4" />
            <span>Chạy kiểm tra quy tắc ngay</span>
          </button>
        }
      />

      <div className="p-3.5 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-xs text-[#64748B] flex items-center gap-2">
        <Activity className="w-4 h-4 text-[#398D45] shrink-0" />
        <span>
          Lưu ý Demo Mode: Các quy tắc IF-THEN chạy ngay khi người dùng thao tác nghiệp vụ hoặc bấm &quot;Chạy kiểm tra quy tắc ngay&quot; trên trình duyệt, chưa chạy tiến trình ngầm 24/7 ở server.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.automationRules.map((rule) => (
          <div
            key={rule.id}
            className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold">{rule.name}</h3>
                  <StatusLabel text={rule.enabled ? 'Đang bật' : 'Đang tắt'} tone={rule.enabled ? 'green' : 'slate'} />
                </div>
                <button
                  type="button"
                  onClick={() => toggleAutomationRule(rule.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    rule.enabled
                      ? 'bg-[#398D45] text-white'
                      : 'border border-[#E2E8E0] dark:border-[#1F382C] text-[#64748B]'
                  }`}
                >
                  {rule.enabled ? 'Bật' : 'Tắt'}
                </button>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <p>
                  <span className="font-semibold text-[#103D2C] dark:text-[#8BC34A]">NẾU (IF):</span>{' '}
                  {rule.conditionText}
                </p>
                <p>
                  <span className="font-semibold text-[#D5A43C]">THÌ (THEN):</span> {rule.actionText}
                </p>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between text-[11px] text-[#64748B]">
              <span>Số lần kích hoạt: {rule.triggerCount}</span>
              <span>
                Lần gần nhất: {rule.lastTriggeredAt ? formatDateTimeVN(rule.lastTriggeredAt) : 'Chưa kích hoạt'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
