import { formatDaysCount, formatINR, getMonthLabelFromKey } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import { AppLanguage, StaffMonthSummary } from "@/types/hisaab";

export interface SalarySlipPayload {
  ownerName: string;
  summary: StaffMonthSummary;
  language: AppLanguage;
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
  const { ownerName, summary, language } = payload;
  const t = getStrings(language);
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
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, width, height);

  // Main Card
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 32);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#1e293b";
  ctx.stroke();

  // Header Banner
  drawRoundedRect(ctx, 56, 56, width - 112, 132, 24);
  ctx.fillStyle = "#10b981";
  ctx.fill();

  ctx.fillStyle = "#020617";
  ctx.font = `900 40px ${fontStack}`;
  ctx.fillText(`₹ Hisaab • ${t.slipHeading}`, 88, 118);

  ctx.font = `700 24px ${fontStack}`;
  ctx.fillText(`${t.slipMonth}: ${monthLabel}`, 88, 160);

  // Owner & Staff Info Box
  drawRoundedRect(ctx, 56, 214, width - 112, 128, 22);
  ctx.fillStyle = "#1e293b";
  ctx.fill();

  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 20px ${fontStack}`;
  ctx.fillText(t.slipOwner, 86, 256);
  ctx.fillText(t.slipStaff, width / 2 + 16, 256);

  ctx.fillStyle = "#f8fafc";
  ctx.font = `800 28px ${fontStack}`;
  ctx.fillText(ownerName || "Owner", 86, 298);
  ctx.fillText(summary.staffName, width / 2 + 16, 298);

  if (summary.mobile) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(summary.mobile, width / 2 + 16, 326);
  }

  // Attendance Grid (6 pills in 2 rows of 3)
  const stats = [
    { label: t.slipPresent, value: String(summary.present), color: "#34d399" },
    { label: t.slipHalfDay, value: String(summary.halfDay), color: "#fbbf24" },
    { label: t.slipAbsent, value: String(summary.absent), color: "#fb7185" },
    { label: t.slipLeave, value: String(summary.leave), color: "#38bdf8" },
    { label: t.slipHoliday, value: String(summary.holiday), color: "#c084fc" },
    {
      label: t.slipWorkingDays,
      value: `${formatDaysCount(summary.workingDays)} / ${summary.daysInMonth}`,
      color: "#ffffff",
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
    ctx.fillStyle = "#0b1220";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e293b";
    ctx.stroke();

    ctx.fillStyle = item.color;
    ctx.font = `800 30px ${fontStack}`;
    ctx.fillText(item.value, cx + 18, cy + 44);

    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 18px ${fontStack}`;
    ctx.fillText(item.label, cx + 18, cy + 74);
  });

  // Salary Breakdown Card
  const boxY = 594;
  drawRoundedRect(ctx, 56, boxY, width - 112, 464, 24);
  ctx.fillStyle = "#0b1220";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1e293b";
  ctx.stroke();

  const rows: Array<{
    label: string;
    value: string;
    color: string;
    isTotal?: boolean;
  }> = [
    {
      label: t.slipMonthlySalary,
      value:
        summary.monthlySalary !== null
          ? formatINR(summary.monthlySalary)
          : "—",
      color: "#e2e8f0",
    },
    {
      label: t.slipEarnedSalary,
      value:
        summary.earnedSalary !== null ? formatINR(summary.earnedSalary) : "—",
      color: "#ffffff",
    },
    {
      label:
        summary.overtimeHours > 0
          ? `${t.slipOvertime} (${formatDaysCount(summary.overtimeHours)} hr)`
          : t.slipOvertime,
      value: `+ ${formatINR(summary.overtimeTotal)}`,
      color: "#38bdf8",
    },
    {
      label: t.slipBonus,
      value: `+ ${formatINR(summary.bonusTotal)}`,
      color: "#34d399",
    },
    {
      label: t.slipAdvanceDeducted,
      value: `- ${formatINR(summary.advanceTotal)}`,
      color: "#fb7185",
    },
    {
      label: t.slipFinalPayable,
      value:
        summary.payableAmount !== null ? formatINR(summary.payableAmount) : "—",
      color: "#10b981",
      isTotal: true,
    },
  ];

  rows.forEach((row, idx) => {
    const ry = boxY + 52 + idx * 66;
    if (row.isTotal) {
      drawRoundedRect(ctx, 76, ry - 36, width - 152, 74, 18);
      ctx.fillStyle = "#064e3b";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#10b981";
      ctx.stroke();
    } else if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(84, ry - 44);
      ctx.lineTo(width - 84, ry - 44);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = row.isTotal ? "#ecfdf5" : "#cbd5e1";
    ctx.font = `${row.isTotal ? "800 26px" : "600 23px"} ${fontStack}`;
    ctx.fillText(row.label, 96, ry + (row.isTotal ? 10 : 0));

    ctx.fillStyle = row.isTotal ? "#34d399" : row.color;
    ctx.font = `${row.isTotal ? "900 32px" : "800 25px"} ${fontStack}`;
    ctx.textAlign = "right";
    ctx.fillText(row.value, width - 96, ry + (row.isTotal ? 12 : 0));
    ctx.textAlign = "left";
  });

  // Footer
  ctx.fillStyle = "#64748b";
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
  const { ownerName, summary, language } = payload;
  const t = getStrings(language);
  const monthLabel = getMonthLabelFromKey(summary.monthKey);

  const lines = [
    `*Hisaab • ${t.slipHeading}*`,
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
    `${t.slipMonthlySalary}: ${
      summary.monthlySalary !== null ? formatINR(summary.monthlySalary) : "—"
    }`,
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
