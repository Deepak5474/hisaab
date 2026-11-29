import {
  AttendanceRecord,
  HisaabData,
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

export function computeStaffMonthSummary(
  member: StaffMember,
  recordsMap: Record<string, AttendanceRecord> | undefined,
  monthKey: string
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

  const payableAmount =
    salary !== null
      ? Math.round(((salary / daysInMonth) * workingDays) * 100) / 100
      : null;

  return {
    staffId: member.id,
    staffName: member.name,
    mobile: member.mobile,
    monthlySalary: salary,
    monthKey,
    daysInMonth,
    present,
    absent,
    leave,
    halfDay,
    holiday,
    workingDays,
    payableAmount,
  };
}

export function computeAllStaffMonthSummaries(
  data: HisaabData,
  monthKey: string
): StaffMonthSummary[] {
  return data.staff.map((member) =>
    computeStaffMonthSummary(member, data.staffAttendance[member.id], monthKey)
  );
}
