import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { formatDistanceToNow, isPast } from "date-fns";
import { ru } from "date-fns/locale";
import type { Poll } from "@shared/schema";

interface TimerDisplayProps {
  pollId?: string; // Если не указан, используем первый активный
}

export function TimerDisplay({ pollId }: TimerDisplayProps = {}) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  
  const { data: activePolls = [] } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
    refetchInterval: 30000, // Update every 30 seconds
  });

  // Находим указанный опрос или используем первый активный
  const activePoll = pollId 
    ? activePolls.find(poll => poll.id === pollId) 
    : activePolls[0];

  useEffect(() => {
    if (!activePoll) {
      if (pollId && activePolls.length > 0) {
        // Указанный pollId не найден среди активных
        setTimeLeft("Опрос не найден");
      } else if (!pollId && activePolls.length > 0) {
        // pollId не указан, но есть активные опросы
        setTimeLeft("Выберите голосование");
      } else {
        // Нет активных опросов
        setTimeLeft("Нет активных голосований");
      }
      return;
    }

    const updateTimer = () => {
      const endTime = new Date(activePoll.endAt);
      const now = new Date();

      if (isPast(endTime)) {
        setTimeLeft("Голосование завершено");
        return;
      }

      const diff = endTime.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (days > 0) {
        setTimeLeft(`${days} дн. ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      } else {
        setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [activePoll]);

  return (
    <div className="bg-destructive/10 px-4 py-2 rounded-md border border-destructive/20">
      <div className="flex items-start gap-2">
        <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div className="flex flex-col">
          <div className="text-sm text-destructive font-medium">
            До окончания:
          </div>
          <div className="text-sm text-destructive font-mono" data-testid="timer-display">
            {timeLeft}
          </div>
        </div>
      </div>
    </div>
  );
}
