// "27 Dec 2026", in UTC because frontmatter dates are parsed as UTC midnight
export const getFormattedDate = (date: Date) => date.toUTCString().slice(5, 16)

export function calculateDuration(start: string, end: string | undefined): string {
  const startDate = new Date(start);
  const endDate = end ? new Date(end) : new Date();

  let years = endDate.getFullYear() - startDate.getFullYear();
  let months = (endDate.getMonth() - startDate.getMonth()) + 1; // calculate from the end of the end month

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0) {
    return `${months} ${months === 1 ? 'mo' : 'mos'}`;
  } else if (months === 0) {
    return `${years} ${years === 1 ? 'yr' : 'yrs'}`;
  } else {
    return `${years} ${years === 1 ? 'yr' : 'yrs'} ${months} ${months === 1 ? 'mo' : 'mos'}`;
  }
}