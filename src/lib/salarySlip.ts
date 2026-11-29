import { formatStaffRateText } from "@/lib/attendance";
import { formatDaysCount, formatINR, getMonthLabelFromKey } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import { AppLanguage, AppTheme, StaffMonthSummary } from "@/types/hisaab";

export interface SalarySlipPayload {
  ownerName: string;
  businessName?: string;
  summary: StaffMonthSummary;
  language: AppLanguage;
  theme?: AppTheme;
}

interface SlipPalette {
  bg: string;
  bgEnd?: string;
  bgMid?: string;
  card: string;
  cardBorder: string;
  subCard: string;
  headerBg: string;
  headerText: string;
  text: string;
  muted: string;
  totalBg: string;
  totalBorder: string;
  totalLabel: string;
  totalValue: string;
  present: string;
  halfDay: string;
  absent: string;
  leave: string;
  holiday: string;
  ot: string;
  bonus: string;
  advance: string;
}

function getSlipPalette(theme: AppTheme = "dark_green"): SlipPalette {
  switch (theme) {
    case "light":
      return {
        bg: "#f1f5f9",
        card: "#ffffff",
        cardBorder: "#cbd5e1",
        subCard: "#f8fafc",
        headerBg: "#059669",
        headerText: "#ffffff",
        text: "#0f172a",
        muted: "#475569",
        totalBg: "#d1fae5",
        totalBorder: "#059669",
        totalLabel: "#064e3b",
        totalValue: "#047857",
        present: "#047857",
        halfDay: "#b45309",
        absent: "#be123c",
        leave: "#0369a1",
        holiday: "#7e22ce",
        ot: "#0369a1",
        bonus: "#047857",
        advance: "#be123c",
      };
    case "royal_blue":
      return {
        bg: "#050b1f",
        card: "#0d193e",
        cardBorder: "#1d3270",
        subCard: "#08112d",
        headerBg: "#3b82f6",
        headerText: "#ffffff",
        text: "#f8fafc",
        muted: "#93c5fd",
        totalBg: "#172554",
        totalBorder: "#60a5fa",
        totalLabel: "#eff6ff",
        totalValue: "#60a5fa",
        present: "#34d399",
        halfDay: "#fbbf24",
        absent: "#fb7185",
        leave: "#38bdf8",
        holiday: "#c084fc",
        ot: "#60a5fa",
        bonus: "#34d399",
        advance: "#fb7185",
      };
    case "kesariya":
      return {
        bg: "#120904",
        card: "#221309",
        cardBorder: "#4a2a14",
        subCard: "#160c05",
        headerBg: "#f97316",
        headerText: "#140b05",
        text: "#fff7ed",
        muted: "#e2ab7e",
        totalBg: "#431407",
        totalBorder: "#fb923c",
        totalLabel: "#ffedd5",
        totalValue: "#fb923c",
        present: "#34d399",
        halfDay: "#fbbf24",
        absent: "#fb7185",
        leave: "#38bdf8",
        holiday: "#c084fc",
        ot: "#fdba74",
        bonus: "#34d399",
        advance: "#fb7185",
      };
    case "ios_glass":
      return {
        bg: "#1e3a8a",
        bgMid: "#6d28d9",
        bgEnd: "#db2777",
        card: "rgba(255, 255, 255, 0.16)",
        cardBorder: "rgba(255, 255, 255, 0.35)",
        subCard: "rgba(15, 23, 42, 0.34)",
        headerBg: "rgba(255, 255, 255, 0.24)",
        headerText: "#ffffff",
        text: "#ffffff",
        muted: "rgba(255, 255, 255, 0.78)",
        totalBg: "rgba(56, 189, 248, 0.24)",
        totalBorder: "rgba(186, 230, 253, 0.65)",
        totalLabel: "#ffffff",
        totalValue: "#bae6fd",
        present: "#6ee7b7",
        halfDay: "#fde68a",
        absent: "#fecdd3",
        leave: "#bae6fd",
        holiday: "#e9d5ff",
        ot: "#bae6fd",
        bonus: "#6ee7b7",
        advance: "#fecdd3",
      };
    case "dark_green":
    default:
      return {
        bg: "#020617",
        card: "#0f172a",
        cardBorder: "#1e293b",
        subCard: "#0b1220",
        headerBg: "#10b981",
        headerText: "#020617",
        text: "#f8fafc",
        muted: "#94a3b8",
        totalBg: "#064e3b",
        totalBorder: "#10b981",
        totalLabel: "#ecfdf5",
        totalValue: "#34d399",
        present: "#34d399",
        halfDay: "#fbbf24",
        absent: "#fb7185",
        leave: "#38bdf8",
        holiday: "#c084fc",
        ot: "#38bdf8",
        bonus: "#34d399",
        advance: "#fb7185",
      };
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderSalarySlipPng(
  payload: SalarySlipPayload
): Promise<Blob> {
  const {
    ownerName,
    businessName,
    summary,
    language,
    theme = "dark_green",
  } = payload;
  const t = getStrings(language);
  const p = getSlipPalette(theme);
  const monthLabel = getMonthLabelFromKey(summary.monthKey);

  const width = 840;
  const height = 1180;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  const fontStack =
    "system-ui, -apple-system, 'Segoe UI', 'Noto Sans Devanagari', Roboto, sans-serif";

  // Background
  if (p.bgEnd && p.bgMid) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, p.bg);
    grad.addColorStop(0.5, p.bgMid);
    grad.addColorStop(1, p.bgEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = p.bg;
  }
  ctx.fillRect(0, 0, width, height);

  // Main Card
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 36);
  ctx.fillStyle = p.card;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  // Header Banner
  drawRoundedRect(ctx, 56, 56, width - 112, 132, 24);
  ctx.fillStyle = p.headerBg;
  ctx.fill();
  if (theme === "ios_glass") {
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.cardBorder;
    ctx.stroke();
  }

  ctx.fillStyle = p.headerText;
  ctx.font = `900 38px ${fontStack}`;
  ctx.fillText(
    businessName ? `${businessName} • ${t.slipHeading}` : `₹ Hisaab • ${t.slipHeading}`,
    88,
    118
  );

  ctx.font = `700 24px ${fontStack}`;
  ctx.fillText(`${t.slipMonth}: ${monthLabel}`, 88, 160);

  // Owner & Staff Info Box
  drawRoundedRect(ctx, 56, 214, width - 112, 128, 22);
  ctx.fillStyle = p.subCard;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  ctx.fillStyle = p.muted;
  ctx.font = `600 20px ${fontStack}`;
  ctx.fillText(t.slipOwner, 86, 256);
  ctx.fillText(t.slipStaff, width / 2 + 16, 256);

  ctx.fillStyle = p.text;
  ctx.font = `800 28px ${fontStack}`;
  ctx.fillText(ownerName || "Owner", 86, 298);
  ctx.fillText(summary.staffName, width / 2 + 16, 298);

  if (businessName) {
    ctx.fillStyle = p.muted;
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(businessName, 86, 326);
  }

  if (summary.mobile) {
    ctx.fillStyle = p.muted;
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(summary.mobile, width / 2 + 16, 326);
  }

  // Attendance Grid
  const stats = [
    { label: t.slipPresent, value: String(summary.present), color: p.present },
    { label: t.slipHalfDay, value: String(summary.halfDay), color: p.halfDay },
    { label: t.slipAbsent, value: String(summary.absent), color: p.absent },
    { label: t.slipLeave, value: String(summary.leave), color: p.leave },
    { label: t.slipHoliday, value: String(summary.holiday), color: p.holiday },
    {
      label: t.slipWorkingDays,
      value: `${formatDaysCount(summary.workingDays)} / ${summary.daysInMonth}`,
      color: p.text,
    },
  ];

  const cardW = (width - 112 - 28) / 3;
  const cardH = 92;
  stats.forEach((item, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 56 + col * (cardW + 14);
    const cy = 368 + row * (cardH + 14);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 18);
    ctx.fillStyle = p.subCard;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.cardBorder;
    ctx.stroke();

    ctx.fillStyle = item.color;
    ctx.font = `800 30px ${fontStack}`;
    ctx.fillText(item.value, cx + 18, cy + 44);

    ctx.fillStyle = p.muted;
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(item.label, cx + 18, cy + 74);
  });

  // Salary Breakdown Card
  const boxY = 594;
  drawRoundedRect(ctx, 56, boxY, width - 112, 464, 24);
  ctx.fillStyle = p.subCard;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  const rateDisplay = formatStaffRateText(
    summary.salaryType,
    summary.salaryRate,
    language
  );
  const salaryTypeBadge =
    summary.salaryType === "daily" ? t.salaryTypeDaily : t.salaryTypeMonthly;

  const rows: Array<{
    label: string;
    value: string;
    color: string;
    isTotal?: boolean;
  }> = [
    {
      label: `${salaryTypeBadge}`,
      value: summary.salaryRate !== null ? rateDisplay : "—",
      color: p.text,
    },
    {
      label: t.slipEarnedSalary,
      value:
        summary.earnedSalary !== null ? formatINR(summary.earnedSalary) : "—",
      color: p.text,
    },
    {
      label:
        summary.overtimeHours > 0
          ? `${t.slipOvertime} (${formatDaysCount(summary.overtimeHours)} hr)`
          : t.slipOvertime,
      value: `+ ${formatINR(summary.overtimeTotal)}`,
      color: p.ot,
    },
    {
      label: t.slipBonus,
      value: `+ ${formatINR(summary.bonusTotal)}`,
      color: p.bonus,
    },
    {
      label: t.slipAdvanceDeducted,
      value: `- ${formatINR(summary.advanceTotal)}`,
      color: p.advance,
    },
    {
      label: t.slipFinalPayable,
      value:
        summary.payableAmount !== null ? formatINR(summary.payableAmount) : "—",
      color: p.totalValue,
      isTotal: true,
    },
  ];

  rows.forEach((row, idx) => {
    const ry = boxY + 52 + idx * 66;
    if (row.isTotal) {
      drawRoundedRect(ctx, 76, ry - 36, width - 152, 74, 18);
      ctx.fillStyle = p.totalBg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.totalBorder;
      ctx.stroke();
    } else if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(84, ry - 44);
      ctx.lineTo(width - 84, ry - 44);
      ctx.strokeStyle = p.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = row.isTotal ? p.totalLabel : p.muted;
    ctx.font = `${row.isTotal ? "800 26px" : "600 23px"} ${fontStack}`;
    ctx.fillText(row.label, 96, ry + (row.isTotal ? 10 : 0));

    ctx.fillStyle = row.isTotal ? p.totalValue : row.color;
    ctx.font = `${row.isTotal ? "900 32px" : "800 25px"} ${fontStack}`;
    ctx.textAlign = "right";
    ctx.fillText(row.value, width - 96, ry + (row.isTotal ? 12 : 0));
    ctx.textAlign = "left";
  });

  // Footer
  ctx.fillStyle = p.muted;
  ctx.font = `600 18px ${fontStack}`;
  ctx.textAlign = "center";
  ctx.fillText("Hisaab App • Offline Attendance & Salary", width / 2, height - 60);
  ctx.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not generate PNG blob"));
    }, "image/png");
  });
}

export function buildSalarySlipText(payload: SalarySlipPayload): string {
  const { ownerName, businessName, summary, language } = payload;
  const t = getStrings(language);
  const monthLabel = getMonthLabelFromKey(summary.monthKey);

  const lines = [
    businessName
      ? `*${businessName} • ${t.slipHeading}*`
      : `*Hisaab • ${t.slipHeading}*`,
    `${t.slipOwner}: ${ownerName}`,
    `${t.slipStaff}: ${summary.staffName}`,
    `${t.slipMonth}: ${monthLabel}`,
    "",
    `${t.slipPresent}: ${summary.present}`,
    `${t.slipHalfDay}: ${summary.halfDay}`,
    `${t.slipAbsent}: ${summary.absent}`,
    `${t.slipLeave}: ${summary.leave}`,
    `${t.slipHoliday}: ${summary.holiday}`,
    `${t.slipWorkingDays}: ${formatDaysCount(summary.workingDays)} / ${summary.daysInMonth}`,
    "",
    `${
      summary.salaryType === "daily" ? t.salaryTypeDaily : t.salaryTypeMonthly
    }: ${formatStaffRateText(summary.salaryType, summary.salaryRate, language)}`,
    `${t.slipEarnedSalary}: ${
      summary.earnedSalary !== null ? formatINR(summary.earnedSalary) : "—"
    }`,
    `${t.slipOvertime}: +${formatINR(summary.overtimeTotal)}`,
    `${t.slipBonus}: +${formatINR(summary.bonusTotal)}`,
    `${t.slipAdvanceDeducted}: -${formatINR(summary.advanceTotal)}`,
    `*${t.slipFinalPayable}: ${
      summary.payableAmount !== null ? formatINR(summary.payableAmount) : "—"
    }*`,
  ];

  return lines.join("\n");
}

export function formatWhatsAppUrl(mobile: string | undefined, text: string): string {
  const encoded = encodeURIComponent(text);
  if (!mobile) {
    return `https://wa.me/?text=${encoded}`;
  }
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 10) {
    return `https://wa.me/91${digits}?text=${encoded}`;
  }
  if (digits.length > 10) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
