/**
 * Calculate position style for schedule block based on time
 * @param {string} startTime - Format: "HH:mm"
 * @param {string} endTime - Format: "HH:mm"
 * @returns {Object} Style object with top and height
 */
export function getPositionStyle(startTime, endTime) {
  const PIXELS_PER_HOUR = 64; // h-16 = 64px
  const MIN_HEIGHT = 40; // Minimum clickable height

  const parseTime = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const startMinutes = parseTime(startTime);
  const endMinutes = parseTime(endTime);
  const durationMinutes = endMinutes - startMinutes;

  const top = (startMinutes * PIXELS_PER_HOUR) / 60;
  const calculatedHeight = (durationMinutes * PIXELS_PER_HOUR) / 60;
  const height = Math.max(calculatedHeight, MIN_HEIGHT);

  return {
    top: `${top}px`,
    height: `${height}px`,
  };
}

/**
 * Get current time indicator position
 * @returns {string} Top position in pixels
 */
export function getCurrentTimePosition() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  const PIXELS_PER_HOUR = 64;
  
  return `${(totalMinutes * PIXELS_PER_HOUR) / 60}px`;
}

/**
 * Format time string for display
 * @param {string} time - Format: "HH:mm"
 * @returns {string} Formatted time
 */
export function formatTime(time) {
  return time;
}

/**
 * Get week dates from a given date
 * @param {Date} date - Reference date
 * @returns {Date[]} Array of 7 dates (Sunday to Saturday)
 */
export function getWeekDates(date) {
  const current = new Date(date);
  const day = current.getDay();
  const diff = current.getDate() - day; // Get Sunday of current week
  
  const weekDates = [];
  for (let i = 0; i < 7; i++) {
    const weekDate = new Date(current);
    weekDate.setDate(diff + i);
    weekDates.push(weekDate);
  }
  
  return weekDates;
}

/**
 * Format date for display
 * @param {Date} date
 * @param {boolean} short - Use short format
 * @returns {string}
 */
export function formatDate(date, short = false) {
  if (short) {
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
  return date.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  });
}

