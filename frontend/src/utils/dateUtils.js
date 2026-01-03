// Utility functions for date formatting with IST timezone
import { format, addDays } from 'date-fns';

/**
 * Convert UTC date to IST (Indian Standard Time, UTC+5:30)
 * @param {Date|string} date - Date object or ISO string
 * @returns {Date} Date object adjusted to IST
 */
export const convertToIST = (date) => {
    const d = new Date(date);
    // Add 5 hours 30 minutes to convert UTC to IST
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    return new Date(d.getTime() + istOffset);
};

/**
 * Format date to IST timezone string for display
 * @param {Date|string} date - Date object or ISO string
 * @param {string} formatString - Format string compatible with date-fns
 * @returns {string} Formatted date string in IST
 */
export const formatToIST = (date, formatString = 'MMM dd, yyyy') => {
    if (!date) return '';
    const istDate = convertToIST(date);
    return format(istDate, formatString);
};

/**
 * Get today's date in IST for date input min/max attributes
 * @returns {string} Date string in yyyy-MM-dd format
 */
export const getTodayIST = () => {
    const now = new Date();
    const istDate = convertToIST(now);
    return format(istDate, 'yyyy-MM-dd');
};

/**
 * Parse date string and convert to IST Date object
 * @param {string} dateString - Date string (e.g., from API or form input)
 * @returns {Date} IST Date object
 */
export const parseToIST = (dateString) => {
    if (!dateString) return null;
    return convertToIST(new Date(dateString));
};

/**
 * Calculate difference in days between two dates
 * @param {Date|string} startDate 
 * @param {Date|string} endDate 
 * @returns {number} Number of days
 */
export const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays + 1; // Include both start and end dates
};

/**
 * Check if a date is a weekend (Saturday or Sunday)
 * @param {Date|string} date 
 * @returns {boolean}
 */
export const isWeekend = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

/**
 * Get tomorrow's date in IST
 * @returns {string} Date string in yyyy-MM-dd format
 */
export const getTomorrowIST = () => {
    const now = new Date();
    const istDate = convertToIST(now);
    const tomorrow = addDays(istDate, 1);
    return format(tomorrow, 'yyyy-MM-dd');
};

/**
 * Format time string to IST
 * @param {string} timeString - Time string in HH:MM:SS format
 * @returns {string} Formatted time in IST (e.g., "09:30 AM")
 */
export const formatTimeToIST = (timeString) => {
    if (!timeString) return '-';

    // If it's a full datetime string with UTC indicator
    if (timeString.includes('T') || (timeString.includes('Z'))) {
        const dt = convertToIST(timeString);
        return format(dt, 'hh:mm a');
    }

    // If it's just a time string (HH:MM:SS or HH:MM), it's already in IST
    // Just parse and format it without conversion
    const [hours, minutes] = timeString.split(':');
    const timeDate = new Date();
    timeDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return format(timeDate, 'hh:mm a');
};
