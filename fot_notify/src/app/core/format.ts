export function formatMoney(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function formatKickoff(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Time unavailable';
  }
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatUpdated(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function initials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-zÀ-ÿ]/g, ''))
    .filter((word) => word && !['fc', 'ac', 'cf', 'sc'].includes(word.toLowerCase()));
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  const compact = (words[0] || name).replace(/[^A-Za-zÀ-ÿ]/g, '');
  return compact.slice(0, 2).toUpperCase();
}

export function statusLabel(status: string): string {
  if (status === 'AWAITING') {
    return 'Awaiting result';
  }
  if (status === 'LIVE') {
    return 'Live';
  }
  if (status === 'FINISHED') {
    return 'Finished';
  }
  if (status === 'UPCOMING') {
    return 'Upcoming';
  }
  return status;
}
