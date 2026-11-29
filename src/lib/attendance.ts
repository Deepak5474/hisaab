import {
  AdvanceRecord,
  AttendanceRecord,
  BonusRecord,
  HisaabData,
  OvertimeRecord,
  StaffMember,
  StaffMonthSummary,
} from "@/types/hisaab";

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getDaysInMonthFromKey(monthKey: string): number {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeStaffMonthSummary(
  member: StaffMember,
  recordsMap: Record<string, AttendanceRecord> | undefined,
  monthKey: string,
  advances: AdvanceRecord[] = [],
  overtimeEntries: OvertimeRecord[] = [],
  bonusEntries: BonusRecord[] = []
): StaffMonthSummary {
  const daysInMonth = getDaysInMonthFromKey(monthKey);
  let present = 0;
  let absent = 0;
  let leave = 0;
  let halfDay = 0;
  let holiday = 0;

  if (recordsMap) {
    for (const rec of Object.values(recordsMap)) {
      if (!rec.date.startsWith(monthKey)) continue;
      if (rec.status === "present") present += 1;
      else if (rec.status === "absent") absent += 1;
      else if (rec.status === "leave") leave += 1;
      else if (rec.status === "half_day") halfDay += 1;
      else if (rec.status === "holiday") holiday += 1;
    }
  }

  // Half Day counts as 0.5 and Holiday counts as paid (1)
  const workingDays = present + halfDay * 0.5 + holiday;
  const salary =
    typeof member.monthlySalary === "number" && member.monthlySalary > 0
      ? member.monthlySalary
      : null;
  const overtimeRate =
    typeof member.overtimeRate === "number" && member.overtimeRate > 0
      ? member.overtimeRate
      : null;

  const earnedSalary =
    salary !== null ? round2((salary / daysInMonth) * workingDays) : null;

  let overtimeHours = 0;
  let overtimeTotal = 0;
  for (const ot of overtimeEntries) {
    if (ot.staffId === member.id && ot.date.startsWith(monthKey)) {
      overtimeHours += ot.hours;
      overtimeTotal += ot.amount;
    }
  }
  overtimeHours = round2(overtimeHours);
  overtimeTotal = round2(overtimeTotal);

  let bonusTotal = 0;
  for (const bonus of bonusEntries) {
    if (bonus.staffId === member.id && bonus.date.startsWith(monthKey)) {
      bonusTotal += bonus.amount;
    }
  }
  bonusTotal = round2(bonusTotal);

  let advanceTotal = 0;
  for (const adv of advances) {
    if (adv.staffId === member.id && adv.date.startsWith(monthKey)) {
      advanceTotal += adv.amount;
    }
  }
  advanceTotal = round2(advanceTotal);

  const hasFinancialData =
    earnedSalary !== null ||
    overtimeTotal > 0 ||
    bonusTotal > 0 ||
    advanceTotal > 0;

  const payableAmount = hasFinancialData
    ? round2((earnedSalary ?? 0) + overtimeTotal + bonusTotal - advanceTotal)
    : null;

  return {
    staffId: member.id,
    staffName: member.name,
    mobile: member.mobile,
    monthlySalary: salary,
    overtimeRate,
    monthKey,
    daysInMonth,
    present,
    absent,
    leave,
    halfDay,
    holiday,
    workingDays,
    earnedSalary,
    overtimeHours,
    overtimeTotal,
    bonusTotal,
    advanceTotal,
    payableAmount,
  };
}

export function computeAllStaffMonthSummaries(
  data: HisaabData,
  monthKey: string
): StaffMonthSummary[] {
  return data.staff.map((member) =>
    computeStaffMonthSummary(
      member,
      data.staffAttendance[member.id],
      monthKey,
      data.advances,
      data.overtimeEntries,
      data.bonusEntries
    )
  );
}
