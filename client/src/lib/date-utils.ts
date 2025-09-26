import { format, parseISO, formatDistanceToNow, isPast, isFuture, isWithinInterval } from 'date-fns';
import { ru } from 'date-fns/locale';

/**
 * Formats a date for display in Russian locale
 */
export function formatDate(date: Date | string, formatString: string = 'dd.MM.yyyy'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, formatString, { locale: ru });
}

/**
 * Formats a date and time for display in Russian locale
 */
export function formatDateTime(date: Date | string, formatString: string = 'dd.MM.yyyy HH:mm'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, formatString, { locale: ru });
}

/**
 * Formats date for datetime-local input
 */
export function formatForInput(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, "yyyy-MM-dd'T'HH:mm");
}

/**
 * Gets relative time until/since a date in Russian
 */
export function getRelativeTime(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, { 
    locale: ru,
    addSuffix: true 
  });
}

/**
 * Checks if a date is in the past
 */
export function isDatePast(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return isPast(dateObj);
}

/**
 * Checks if a date is in the future
 */
export function isDateFuture(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return isFuture(dateObj);
}

/**
 * Checks if current time is within a date range
 */
export function isCurrentlyActive(startDate: Date | string, endDate: Date | string): boolean {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
  const now = new Date();
  
  return isWithinInterval(now, { start, end });
}

/**
 * Gets poll status based on dates and active flag
 */
export function getPollStatus(
  startDate: Date | string,
  endDate: Date | string,
  isActive: boolean
): {
  status: 'scheduled' | 'active' | 'ended' | 'inactive';
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
} {
  if (!isActive) {
    return {
      status: 'inactive',
      label: 'Неактивно',
      variant: 'secondary'
    };
  }

  const now = new Date();
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;

  if (now < start) {
    return {
      status: 'scheduled',
      label: 'Запланировано',
      variant: 'outline'
    };
  }

  if (now > end) {
    return {
      status: 'ended',
      label: 'Завершено',
      variant: 'secondary'
    };
  }

  return {
    status: 'active',
    label: 'Активно',
    variant: 'default'
  };
}

/**
 * Calculates time remaining until a date
 */
export function getTimeRemaining(endDate: Date | string): {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
} {
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
  const now = new Date();
  const total = end.getTime() - now.getTime();

  if (total <= 0) {
    return {
      total: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true
    };
  }

  return {
    total,
    days: Math.floor(total / (1000 * 60 * 60 * 24)),
    hours: Math.floor((total % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((total % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((total % (1000 * 60)) / 1000),
    isExpired: false
  };
}

/**
 * Formats time remaining as human-readable string
 */
export function formatTimeRemaining(endDate: Date | string): string {
  const timeLeft = getTimeRemaining(endDate);
  
  if (timeLeft.isExpired) {
    return 'Время истекло';
  }

  const { days, hours, minutes, seconds } = timeLeft;

  if (days > 0) {
    return `${days} дн. ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Validates that end date is after start date
 */
export function validateDateRange(startDate: Date | string, endDate: Date | string): boolean {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
  
  return end > start;
}

/**
 * Gets duration between two dates in a human-readable format
 */
export function getDuration(startDate: Date | string, endDate: Date | string): string {
  const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
  
  const diffInMs = end.getTime() - start.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  const diffInHours = Math.floor((diffInMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (diffInDays > 0) {
    return `${diffInDays} дн. ${diffInHours} ч.`;
  }
  
  return `${diffInHours} ч.`;
}

/**
 * Creates a date range validator for forms
 */
export function createDateRangeValidator(minDurationHours: number = 1) {
  return (startDate: Date | string, endDate: Date | string): string | null => {
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
    
    if (end <= start) {
      return 'Дата окончания должна быть позже даты начала';
    }
    
    const diffInHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (diffInHours < minDurationHours) {
      return `Минимальная продолжительность: ${minDurationHours} ч.`;
    }
    
    return null;
  };
}
