import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TimerDisplay } from "./timer-display";
import { ResultsViewer } from "../results/results-viewer";
import { Vote, Settings, BarChart3, Clock, Users } from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";
import type { Poll } from "@shared/schema";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";

interface WelcomeModalProps {
  onStartVoting: (pollId: string) => void;
}

export function WelcomeModal({ onStartVoting }: WelcomeModalProps) {
  const [showResults, setShowResults] = useState(false);
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const { data: activePolls = [], isLoading } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
  });

  const handleViewResults = (poll: Poll) => {
    setSelectedPoll(poll);
    setShowResults(true);
  };

  const handleCloseResults = () => {
    setShowResults(false);
    setSelectedPoll(null);
  };

  if (showResults && selectedPoll) {
    return <ResultsViewer poll={selectedPoll} onClose={handleCloseResults} />;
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
            
            {/* Информация о голосованиях */}
            <div className="bg-muted rounded-md p-6 mb-8">
              {isLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Загрузка активных голосований...</p>
                </div>
              ) : activePolls.length === 0 ? (
                <div className="text-center py-4">
                  <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Нет активных голосований</h3>
                  <p className="text-muted-foreground">В настоящее время нет доступных голосований.</p>
                </div>
              ) : activePolls.length === 1 ? (
                // Одно голосование - показываем как раньше
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-foreground mb-3">Информация о голосовании</h3>
                  <div className="space-y-3 text-muted-foreground">
                    <div>
                      <MarkdownRenderer content={activePolls[0].welcomeText || activePolls[0].description || ""} />
                    </div>
                    <div>
                      <p className="font-medium">Период голосования:</p>
                      <p className="text-sm mt-1">
                        с {new Date(activePolls[0].startAt).toLocaleDateString('ru-RU')} по {new Date(activePolls[0].endAt).toLocaleDateString('ru-RU')}
                      </p>
                    </div>
                    <div className="text-sm text-destructive font-medium">
                      <TimerDisplay pollId={activePolls[0].id} />
                    </div>
                  </div>
                </div>
              ) : (
                // Множественные голосования - показываем список
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4 text-center">
                    Доступные голосования ({activePolls.length})
                  </h3>
                  <p className="text-center text-muted-foreground mb-6">
                    Выберите голосование, в котором хотите принять участие
                  </p>
                  <div className="space-y-4">
                    {activePolls.map((poll) => {
                      const endTime = new Date(poll.endAt);
                      const timeLeft = formatDistanceToNow(endTime, { addSuffix: true, locale: ru });
                      
                      return (
                        <Card key={poll.id} className="border-2 hover:border-primary/50 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                              <div className="flex-1">
                                <h4 className="font-semibold text-foreground mb-2">{poll.title}</h4>
                                <div className="text-sm text-muted-foreground mb-2">
                                  <MarkdownRenderer content={poll.description || "Описание недоступно"} />
                                </div>
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Завершится {timeLeft}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    Активно
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewResults(poll)}
                                  className="flex items-center gap-1"
                                  data-testid={`button-view-results-${poll.id}`}
                                >
                                  <BarChart3 className="w-3 h-3" />
                                  Результаты
                                </Button>
                                <Button 
                                  size="sm"
                                  onClick={() => onStartVoting(poll.id)}
                                  className="flex items-center gap-1"
                                  data-testid={`button-start-voting-${poll.id}`}
                                >
                                  <Vote className="w-3 h-3" />
                                  Голосовать
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            
            {/* Кнопки для одного голосования */}
            {activePolls.length === 1 && (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => onStartVoting(activePolls[0].id)}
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
                  onClick={() => handleViewResults(activePolls[0])}
                  className="flex items-center gap-2"
                  data-testid="button-view-results" 
                  size="lg"
                >
                  <BarChart3 className="w-4 h-4" />
                  Посмотреть результаты
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
