import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { computeAllStaffMonthSummaries, getDaysInMonthFromKey } from "@/lib/attendance";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { formatDaysCount, getMonthLabelFromKey, pad2 } from "@/lib/format";
import { AttendanceStatus, ExpenseCategory, HisaabData } from "@/types/hisaab";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatInrPlain(amount: number): string {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(amount);
}

function formatPdfRs(amount: number): string {
  return `Rs. ${formatInrPlain(amount)}`;
}

function getMonthSlug(monthKey: string): string {
  return getMonthLabelFromKey(monthKey).replace(/\s+/g, "_");
}

function mapShortMark(status?: AttendanceStatus): string {
  if (!status) return "-";
  switch (status) {
    case "present":
      return "P";
    case "absent":
      return "A";
    case "leave":
      return "L";
    case "half_day":
      return "HD";
    case "holiday":
      return "H";
  }
}

export async function shareOrDownloadBlob(
  blob: Blob,
  filename: string,
  title: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: blob.type });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title,
      });
      return "shared";
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall back to direct file download below
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return "downloaded";
}

// ---------------------------------------------------------------------------
// Staff Month Summary Excel (.xlsx) & PDF (.pdf)
// ---------------------------------------------------------------------------

export async function exportStaffSummaryExcel(
  data: HisaabData,
  monthKey: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const summaries = computeAllStaffMonthSummaries(data, monthKey);
  const daysInMonth = getDaysInMonthFromKey(monthKey);
  const monthLabel = getMonthLabelFromKey(monthKey);
  const filename = `Hisaab_Summary_${getMonthSlug(monthKey)}.xlsx`;

  // Sheet 1: Summary + Total row
  const summaryHeaders = [
    "Staff Name",
    "Salary Type",
    "Rate (₹)",
    "Holiday Paid",
    "Present",
    "Half Day",
    "Absent",
    "Leave",
    "Holidays",
    "Working Days",
    "Earned Salary (₹)",
    "Overtime (₹)",
    "Bonus (₹)",
    "Advance (₹)",
    "Final Payable (₹)",
  ];

  const totals = {
    present: 0,
    halfDay: 0,
    absent: 0,
    leave: 0,
    holiday: 0,
    workingDays: 0,
    earnedSalary: 0,
    overtimeTotal: 0,
    bonusTotal: 0,
    advanceTotal: 0,
    payableAmount: 0,
  };

  const summaryRows = summaries.map((s) => {
    totals.present += s.present;
    totals.halfDay += s.halfDay;
    totals.absent += s.absent;
    totals.leave += s.leave;
    totals.holiday += s.holiday;
    totals.workingDays += s.workingDays;
    totals.earnedSalary += s.earnedSalary ?? 0;
    totals.overtimeTotal += s.overtimeTotal;
    totals.bonusTotal += s.bonusTotal;
    totals.advanceTotal += s.advanceTotal;
    totals.payableAmount += s.payableAmount ?? 0;

    return [
      s.staffName,
      s.salaryType === "daily" ? "Per Day" : "Monthly",
      s.salaryRate ?? 0,
      s.holidayPaid ? "Yes" : "No",
      s.present,
      s.halfDay,
      s.absent,
      s.leave,
      s.holiday,
      round2(s.workingDays),
      round2(s.earnedSalary ?? 0),
      round2(s.overtimeTotal),
      round2(s.bonusTotal),
      round2(s.advanceTotal),
      round2(s.payableAmount ?? 0),
    ];
  });

  const totalRow = [
    "TOTAL",
    "",
    "",
    "",
    totals.present,
    totals.halfDay,
    totals.absent,
    totals.leave,
    totals.holiday,
    round2(totals.workingDays),
    round2(totals.earnedSalary),
    round2(totals.overtimeTotal),
    round2(totals.bonusTotal),
    round2(totals.advanceTotal),
    round2(totals.payableAmount),
  ];

  const sheet1Data = [
    [`${data.profile.businessName || "Hisaab"} - Staff Summary (${monthLabel})`],
    [`Owner: ${data.profile.ownerName}`],
    [],
    summaryHeaders,
    ...summaryRows,
    totalRow,
  ];

  // Sheet 2: Day-by-day attendance matrix (staff in rows, dates in columns)
  const dayColumns: string[] = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    dayColumns.push(pad2(d));
  }

  const dailyHeaders = ["Staff Name", ...dayColumns];
  const dailyRows = data.staff.map((member) => {
    const map = data.staffAttendance[member.id] ?? {};
    const marks = dayColumns.map((d) => {
      const dateKey = `${monthKey}-${d}`;
      return mapShortMark(map[dateKey]?.status);
    });
    return [member.name, ...marks];
  });

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
  const ws2 = XLSX.utils.aoa_to_sheet([dailyHeaders, ...dailyRows]);

  XLSX.utils.book_append_sheet(wb, ws1, "Summary");
  XLSX.utils.book_append_sheet(wb, ws2, "Daily Attendance");

  const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  return shareOrDownloadBlob(
    blob,
    filename,
    `Hisaab Staff Summary - ${monthLabel}`
  );
}

function addPdfWhiteHeader(
  doc: jsPDF,
  data: HisaabData,
  reportTitle: string,
  monthLabel: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Always force solid white background in PDF
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  let textStartX = 14;
  if (data.profile.photoDataUrl) {
    try {
      doc.addImage(data.profile.photoDataUrl, "JPEG", 14, 12, 18, 18);
      textStartX = 36;
    } catch {
      textStartX = 14;
    }
  }

  const bizTitle = data.profile.businessName || "Hisaab";
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(bizTitle, textStartX, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const ownerLine = `Owner: ${data.profile.ownerName}${
    data.profile.mobile ? `  |  Ph: ${data.profile.mobile}` : ""
  }`;
  doc.text(ownerLine, textStartX, 24);
  doc.text(`${reportTitle}  •  ${monthLabel}`, textStartX, 29);

  const generatedDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  doc.setFontSize(9);
  doc.text(`Generated: ${generatedDate}`, pageWidth - 14, 18, {
    align: "right",
  });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(14, 34, pageWidth - 14, 34);

  return 40;
}

export async function exportStaffSummaryPdf(
  data: HisaabData,
  monthKey: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const summaries = computeAllStaffMonthSummaries(data, monthKey);
  const monthLabel = getMonthLabelFromKey(monthKey);
  const filename = `Hisaab_Summary_${getMonthSlug(monthKey)}.pdf`;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const startY = addPdfWhiteHeader(
    doc,
    data,
    "Staff Monthly Summary",
    monthLabel
  );

  const totals = {
    present: 0,
    halfDay: 0,
    absent: 0,
    leave: 0,
    holiday: 0,
    workingDays: 0,
    earnedSalary: 0,
    overtimeTotal: 0,
    bonusTotal: 0,
    advanceTotal: 0,
    payableAmount: 0,
  };

  const bodyRows = summaries.map((s) => {
    totals.present += s.present;
    totals.halfDay += s.halfDay;
    totals.absent += s.absent;
    totals.leave += s.leave;
    totals.holiday += s.holiday;
    totals.workingDays += s.workingDays;
    totals.earnedSalary += s.earnedSalary ?? 0;
    totals.overtimeTotal += s.overtimeTotal;
    totals.bonusTotal += s.bonusTotal;
    totals.advanceTotal += s.advanceTotal;
    totals.payableAmount += s.payableAmount ?? 0;

    return [
      s.staffName,
      s.salaryType === "daily" ? "Day" : "Mo",
      s.salaryRate !== null ? formatInrPlain(s.salaryRate) : "-",
      String(s.present),
      String(s.halfDay),
      String(s.absent),
      String(s.leave),
      String(s.holiday),
      formatDaysCount(s.workingDays),
      s.earnedSalary !== null ? formatInrPlain(s.earnedSalary) : "-",
      formatInrPlain(s.overtimeTotal),
      formatInrPlain(s.bonusTotal),
      formatInrPlain(s.advanceTotal),
      s.payableAmount !== null ? formatPdfRs(s.payableAmount) : "-",
    ];
  });

  const footRow = [
    "TOTAL",
    "",
    "",
    String(totals.present),
    String(totals.halfDay),
    String(totals.absent),
    String(totals.leave),
    String(totals.holiday),
    formatDaysCount(round2(totals.workingDays)),
    formatInrPlain(round2(totals.earnedSalary)),
    formatInrPlain(round2(totals.overtimeTotal)),
    formatInrPlain(round2(totals.bonusTotal)),
    formatInrPlain(round2(totals.advanceTotal)),
    formatPdfRs(round2(totals.payableAmount)),
  ];

  autoTable(doc, {
    startY,
    head: [
      [
        "Staff",
        "Type",
        "Rate",
        "P",
        "HD",
        "A",
        "L",
        "H",
        "Days",
        "Earned",
        "OT",
        "Bonus",
        "Adv",
        "Payable",
      ],
    ],
    body: bodyRows,
    foot: [footRow],
    theme: "grid",
    margin: { left: 10, right: 10 },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [15, 23, 42],
      fillColor: [255, 255, 255],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: "bold" },
      3: { halign: "center" },
      4: { halign: "center" },
      5: { halign: "center" },
      6: { halign: "center" },
      7: { halign: "center" },
      8: { halign: "center", fontStyle: "bold" },
      9: { halign: "right" },
      10: { halign: "right" },
      11: { halign: "right" },
      12: { halign: "right" },
      13: { halign: "right", fontStyle: "bold" },
    },
  });

  const pdfBlob = doc.output("blob");
  return shareOrDownloadBlob(
    pdfBlob,
    filename,
    `Hisaab Staff Summary - ${monthLabel}`
  );
}

// ---------------------------------------------------------------------------
// Kharcha Month Summary Excel (.xlsx) & PDF (.pdf)
// ---------------------------------------------------------------------------

export async function exportKharchaExcel(
  data: HisaabData,
  monthKey: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const monthLabel = getMonthLabelFromKey(monthKey);
  const filename = `Hisaab_Kharcha_${getMonthSlug(monthKey)}.xlsx`;

  const monthExpenses = data.expenses
    .filter((exp) => exp.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const monthTotal = round2(
    monthExpenses.reduce((sum, item) => sum + item.amount, 0)
  );

  const catTotals = new Map<ExpenseCategory, number>();
  for (const exp of monthExpenses) {
    catTotals.set(exp.category, (catTotals.get(exp.category) ?? 0) + exp.amount);
  }

  const categoryRows = EXPENSE_CATEGORIES.map((c) => {
    const amt = round2(catTotals.get(c.value) ?? 0);
    const pct = monthTotal > 0 ? round2((amt / monthTotal) * 100) : 0;
    return [c.label, amt, `${pct}%`];
  }).filter((row) => Number(row[1]) > 0);

  const sheet1Data = [
    [`${data.profile.businessName || "Hisaab"} - Kharcha Summary (${monthLabel})`],
    [`Owner: ${data.profile.ownerName}`],
    [],
    ["Total Kharcha (₹)", monthTotal],
    [
      "Monthly Budget (₹)",
      data.monthlyBudget !== null ? data.monthlyBudget : "Not Set",
    ],
    [],
    ["Category", "Amount (₹)", "Share (%)"],
    ...categoryRows,
    ["TOTAL", monthTotal, monthTotal > 0 ? "100%" : "0%"],
  ];

  const expenseRows = monthExpenses.map((exp) => [
    exp.date,
    exp.category,
    round2(exp.amount),
    exp.note ?? "",
  ]);

  const sheet2Data = [
    ["Date", "Category", "Amount (₹)", "Note"],
    ...expenseRows,
    ["TOTAL", "", monthTotal, ""],
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(sheet1Data),
    "Summary"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(sheet2Data),
    "Expenses"
  );

  const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  return shareOrDownloadBlob(
    blob,
    filename,
    `Hisaab Kharcha Summary - ${monthLabel}`
  );
}

export async function exportKharchaPdf(
  data: HisaabData,
  monthKey: string
): Promise<"shared" | "downloaded" | "cancelled"> {
  const monthLabel = getMonthLabelFromKey(monthKey);
  const filename = `Hisaab_Kharcha_${getMonthSlug(monthKey)}.pdf`;

  const monthExpenses = data.expenses
    .filter((exp) => exp.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const monthTotal = round2(
    monthExpenses.reduce((sum, item) => sum + item.amount, 0)
  );

  const catTotals = new Map<ExpenseCategory, number>();
  for (const exp of monthExpenses) {
    catTotals.set(exp.category, (catTotals.get(exp.category) ?? 0) + exp.amount);
  }

  const categoryRows = EXPENSE_CATEGORIES.map((c) => {
    const amt = round2(catTotals.get(c.value) ?? 0);
    const pct = monthTotal > 0 ? round2((amt / monthTotal) * 100) : 0;
    return [c.label, formatPdfRs(amt), `${pct}%`];
  }).filter((row) => row[1] !== "Rs. 0");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  let nextY = addPdfWhiteHeader(
    doc,
    data,
    "Kharcha Monthly Report",
    monthLabel
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Kharcha: ${formatPdfRs(monthTotal)}`, 14, nextY + 2);
  if (data.monthlyBudget !== null) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Monthly Budget: ${formatPdfRs(data.monthlyBudget)}`,
      14,
      nextY + 8
    );
    nextY += 13;
  } else {
    nextY += 7;
  }

  if (categoryRows.length > 0) {
    autoTable(doc, {
      startY: nextY,
      head: [["Category", "Amount", "Share"]],
      body: categoryRows,
      foot: [["TOTAL", formatPdfRs(monthTotal), "100%"]],
      theme: "grid",
      margin: { left: 14, right: 14 },
      styles: {
        fontSize: 9,
        cellPadding: 2.5,
        textColor: [15, 23, 42],
        fillColor: [255, 255, 255],
      },
      headStyles: {
        fillColor: [5, 150, 105],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
      },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
      },
    });
  }

  const lastTableY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? nextY;

  autoTable(doc, {
    startY: lastTableY + 8,
    head: [["Date", "Category", "Amount", "Note"]],
    body:
      monthExpenses.length > 0
        ? monthExpenses.map((e) => [
            e.date,
            e.category,
            formatPdfRs(e.amount),
            e.note ?? "",
          ])
        : [["No expenses recorded", "-", formatPdfRs(0), ""]],
    foot: [["TOTAL", "", formatPdfRs(monthTotal), ""]],
    theme: "grid",
    margin: { left: 14, right: 14 },
    styles: {
      fontSize: 8.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      fillColor: [255, 255, 255],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: "bold",
    },
    columnStyles: {
      2: { halign: "right" },
    },
  });

  const pdfBlob = doc.output("blob");
  return shareOrDownloadBlob(
    pdfBlob,
    filename,
    `Hisaab Kharcha Report - ${monthLabel}`
  );
}
