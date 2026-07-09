export const START_TIME_OPTIONS = Array.from({ length: 24 }, (_, hour) => ({
  label: String(hour).padStart(2, "0"),
  value: `${String(hour).padStart(2, "0")}:00`,
}));

export const END_TIME_OPTIONS = Array.from({ length: 24 }, (_, index) => {
  const hour = index + 1;
  return {
    label: String(hour).padStart(2, "0"),
    value: `${String(hour).padStart(2, "0")}:00`,
  };
});

export const WHOLE_HOUR_RE = /^([01]\d|2[0-4]):00$/;

export function timeToMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function isWholeHour(time: string) {
  return WHOLE_HOUR_RE.test(time);
}

export function isValidHourRange(startTime: string, endTime: string) {
  return (
    isWholeHour(startTime) &&
    isWholeHour(endTime) &&
    timeToMinutes(startTime) < 24 * 60 &&
    timeToMinutes(startTime) < timeToMinutes(endTime)
  );
}

export function formatHour(time: string) {
  if (!isWholeHour(time)) return time;
  return String(Math.floor(timeToMinutes(time) / 60)).padStart(2, "0");
}

export function formatHourRange(startTime: string, endTime: string) {
  return `${formatHour(startTime)}-${formatHour(endTime)}`;
}
