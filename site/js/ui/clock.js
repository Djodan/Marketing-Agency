// Live local clock in the header chip and the menu: "9:41am", "2 December, 2026".
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatTime(d) {
  return (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + (d.getHours() < 12 ? 'am' : 'pm');
}
export function formatDate(d) {
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + d.getFullYear();
}

export function initClock() {
  const times = document.querySelectorAll('[data-clock="time"]');
  const dates = document.querySelectorAll('[data-clock="date"]');
  const tick = () => {
    const d = new Date(), t = formatTime(d), ds = formatDate(d);
    times.forEach(el => { if (el.textContent !== t) el.textContent = t; });
    dates.forEach(el => { if (el.textContent !== ds) el.textContent = ds; });
  };
  tick();
  setInterval(tick, 1000);
}
