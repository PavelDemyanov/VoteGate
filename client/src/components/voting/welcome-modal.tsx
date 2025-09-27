import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { TimerDisplay } from "./timer-display";
import { ResultsViewer } from "../results/results-viewer";
import { Vote, Settings, BarChart3 } from "lucide-react";
import { Link } from "wouter";
import type { Poll } from "@shared/schema";

interface WelcomeModalProps {
  onStartVoting: () => void;
}

export function WelcomeModal({ onStartVoting }: WelcomeModalProps) {
  const [showResults, setShowResults] = useState(false);
  const { data: activePolls = [], isLoading } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
  });

  const activePoll = activePolls[0]; // Use first active poll

  const handleViewResults = () => {
    if (activePoll) {
      setShowResults(true);
    }
  };

  const handleCloseResults = () => {
    setShowResults(false);
  };

  if (showResults && activePoll) {
    return <ResultsViewer poll={activePoll} onClose={handleCloseResults} />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-primary rounded-md flex items-center justify-center">
                <Vote className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Электронное голосование</h1>
                <p className="text-sm text-muted-foreground">Собственники машиномест</p>
              </div>
            </div>
            
            {/* Кнопка админки */}
            <Link href="/auth">
              <Button 
                variant="ghost" 
                size="sm" 
                className="min-w-[44px] min-h-[44px]" 
                data-testid="button-admin-login"
                aria-label="Вход в панель администратора"
                title="Вход в панель администратора"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Vote className="text-2xl text-primary w-8 h-8" />
            </div>
            
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              Добро пожаловать в систему электронного голосования
            </h2>
            
            <div className="bg-muted rounded-md p-6 mb-8 text-left">
              <h3 className="text-lg font-semibold text-foreground mb-3">Информация о голосовании</h3>
              <div className="space-y-3 text-muted-foreground">
                {isLoading ? (
                  <p>Загрузка информации о голосовании...</p>
                ) : activePoll ? (
                  <>
                    <p>{activePoll.welcomeText || activePoll.description}</p>
                    <div>
                      <p className="font-medium">Период голосования:</p>
                      <p className="text-sm mt-1">
                        с {new Date(activePoll.startAt).toLocaleDateString('ru-RU')} по {new Date(activePoll.endAt).toLocaleDateString('ru-RU')}
                      </p>
                    </div>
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
                size="lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                Приступить к голосованию
              </Button>
              <Button 
                variant="secondary" 
                onClick={handleViewResults}
                disabled={!activePoll}
                className="flex items-center gap-2"
                data-testid="button-view-results" 
                size="lg"
              >
                <BarChart3 className="w-4 h-4" />
                Посмотреть результаты
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
