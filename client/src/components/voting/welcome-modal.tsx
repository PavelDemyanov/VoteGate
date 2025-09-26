import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { TimerDisplay } from "./timer-display";
import { Vote, Settings } from "lucide-react";
import { Link } from "wouter";
import type { Poll } from "@shared/schema";

interface WelcomeModalProps {
  onStartVoting: () => void;
}

export function WelcomeModal({ onStartVoting }: WelcomeModalProps) {
  const { data: activePolls = [], isLoading } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
  });

  const activePoll = activePolls[0]; // Use first active poll

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-lg shadow-2xl max-w-2xl w-full mx-4 p-8 border border-border relative">
        {/* Кнопка админки в верхнем правом углу */}
        <Link href="/auth" className="absolute top-4 right-4">
          <Button variant="ghost" size="sm" className="p-2" data-testid="button-admin-login">
            <Settings className="w-4 h-4" />
          </Button>
        </Link>
        
        <div className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Vote className="text-2xl text-primary w-8 h-8" />
          </div>
          
          <h1 className="text-3xl font-bold text-foreground mb-6">
            Электронное голосование собственников машиномест
          </h1>
          
          <div className="bg-muted rounded-md p-6 mb-8 text-left">
            <h2 className="text-lg font-semibold text-foreground mb-3">Информация о голосовании</h2>
            <div className="space-y-3 text-muted-foreground">
              {isLoading ? (
                <p>Загрузка информации о голосовании...</p>
              ) : activePoll ? (
                <>
                  <p>{activePoll.welcomeText || activePoll.description}</p>
                  <p>
                    Период голосования: с {new Date(activePoll.startAt).toLocaleDateString('ru-RU')} по {new Date(activePoll.endAt).toLocaleDateString('ru-RU')}
                  </p>
                </>
              ) : (
                <p>В настоящее время нет активных голосований.</p>
              )}
              <div className="text-sm text-destructive font-medium">
                <TimerDisplay />
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={onStartVoting}
              disabled={!activePoll || isLoading}
              className="flex items-center gap-2"
              data-testid="button-start-voting"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              Приступить к голосованию
            </Button>
            <Button variant="secondary" data-testid="button-learn-more">
              Узнать больше
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
