import { useState, useEffect, useCallback } from "react";

interface TimerState {
  timeLeft: string;
  isExpired: boolean;
  totalSeconds: number;
}

export function useTimer(endDate: Date | string | null): TimerState {
  const [timerState, setTimerState] = useState<TimerState>({
    timeLeft: "",
    isExpired: false,
    totalSeconds: 0,
  });

  const calculateTimeLeft = useCallback(() => {
    if (!endDate) {
      return {
        timeLeft: "Дата не установлена",
        isExpired: true,
        totalSeconds: 0,
      };
    }

    const end = new Date(endDate);
    const now = new Date();
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) {
      return {
        timeLeft: "Время истекло",
        isExpired: true,
        totalSeconds: 0,
      };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    let timeLeftString = "";
    
    if (days > 0) {
      timeLeftString = `${days} дн. ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      timeLeftString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    return {
      timeLeft: timeLeftString,
      isExpired: false,
      totalSeconds,
    };
  }, [endDate]);

  useEffect(() => {
    const updateTimer = () => {
      setTimerState(calculateTimeLeft());
    };

    // Update immediately
    updateTimer();

    // Set up interval to update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [calculateTimeLeft]);

  return timerState;
}

export function useCountdown(endDate: Date | string | null, onExpire?: () => void) {
  const timer = useTimer(endDate);

  useEffect(() => {
    if (timer.isExpired && onExpire) {
      onExpire();
    }
  }, [timer.isExpired, onExpire]);

  return timer;
}

// Utility function to format duration from seconds
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "00:00:00";
  
  const days = Math.floor(seconds / (24 * 60 * 60));
  const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
  const minutes = Math.floor((seconds % (60 * 60)) / 60);
  const secs = seconds % 60;
  
  if (days > 0) {
    return `${days} дн. ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Utility function to get relative time until a date
export function getTimeUntil(endDate: Date | string): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
} {
  const end = new Date(endDate);
  const now = new Date();
  const diff = Math.max(0, end.getTime() - now.getTime());
  
  return {
    total: diff,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
  };
}
