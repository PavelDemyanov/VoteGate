import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Search, Edit2, BarChart3, Download, Eye, Trash2 } from "lucide-react";
import type { Poll } from "@shared/schema";

interface PollsListProps {
  onEditPoll: (pollId: string) => void;
}

interface PollWithStats extends Poll {
  ballotCount: number;
}

export function PollsList({ onEditPoll }: PollsListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [pollToDelete, setPollToDelete] = useState<Poll | null>(null);
  const { toast } = useToast();

  const { data: polls = [], isLoading } = useQuery<PollWithStats[]>({
    queryKey: ["/api/admin/polls"],
  });

  const updatePollMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Poll> }) => {
      const response = await apiRequest("PUT", `/api/admin/polls/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
      toast({
        title: "Голосование обновлено",
        description: "Изменения успешно сохранены",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка при обновлении",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deletePollMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/admin/polls/${id}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to delete poll");
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
      toast({
        title: "Голосование удалено",
        description: `Удалено: ${data.deletedItems.poll} голосование, ${data.deletedItems.options} вариантов, ${data.deletedItems.ballots} бюллетеней`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка при удалении",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredPolls = polls.filter(poll =>
    poll.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const togglePollStatus = (poll: Poll) => {
    updatePollMutation.mutate({
      id: poll.id,
      updates: { isActive: !poll.isActive },
    });
  };

  const handleDeletePoll = (poll: Poll) => {
    setPollToDelete(poll);
  };

  const confirmDeletePoll = () => {
    if (pollToDelete) {
      deletePollMutation.mutate(pollToDelete.id);
      setPollToDelete(null);
    }
  };

  const getPollStatus = (poll: Poll) => {
    const now = new Date();
    const startTime = new Date(poll.startAt);
    const endTime = new Date(poll.endAt);

    if (!poll.isActive) {
      return { text: "Неактивно", variant: "secondary" as const };
    }

    if (now < startTime) {
      return { text: "Запланировано", variant: "outline" as const };
    }

    if (now > endTime) {
      return { text: "Завершено", variant: "secondary" as const };
    }

    return { text: "Активно", variant: "default" as const };
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p>Загрузка голосований...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Список голосований</CardTitle>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Поиск по названию..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-polls"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {/* Мобильная версия - карточки */}
        <div className="md:hidden space-y-3 p-4">
          {filteredPolls.map((poll) => {
            const status = getPollStatus(poll);
            return (
              <Card 
                key={poll.id} 
                className="shadow-sm border"
                data-testid={`poll-card-${poll.id}`}
              >
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Заголовок и статус */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground truncate" title={poll.title}>{poll.title}</h3>
                        <p className="text-xs text-muted-foreground">#{poll.id.slice(-8).toUpperCase()}</p>
                      </div>
                      <Badge 
                        variant={status.variant}
                        className="cursor-pointer ml-2 flex-shrink-0 min-h-[44px] px-3 active:scale-95 transition-transform"
                        onClick={() => togglePollStatus(poll)}
                        data-testid={`badge-status-${poll.id}`}
                        aria-label={`Изменить статус: текущий статус ${status.text}`}
                        title="Нажмите для изменения статуса"
                      >
                        {status.text}
                      </Badge>
                    </div>
                    
                    {/* Период и бюллетени */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Период:</p>
                        <p className="text-foreground">
                          {new Date(poll.startAt).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })} - 
                          {new Date(poll.endAt).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Бюллетени:</p>
                        <p className="text-foreground font-medium">{poll.ballotCount}</p>
                      </div>
                    </div>
                    
                    {/* Действия */}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => onEditPoll(poll.id)}
                        data-testid={`button-edit-${poll.id}`}
                        className="flex-1"
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Изменить
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        data-testid={`button-results-${poll.id}`}
                        className="min-w-[44px] min-h-[44px]"
                        aria-label="Просмотр результатов"
                      >
                        <BarChart3 className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        data-testid={`button-download-${poll.id}`}
                        className="min-w-[44px] min-h-[44px]"
                        aria-label="Скачать результаты"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeletePoll(poll)}
                        disabled={deletePollMutation.isPending}
                        data-testid={`button-delete-${poll.id}`}
                        className="min-w-[44px] min-h-[44px] text-destructive hover:text-destructive hover:bg-destructive/10"
                        aria-label="Удалить голосование"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Десктопная версия - таблица */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Название
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Статус
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Период
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Бюллетени
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredPolls.map((poll) => {
                const status = getPollStatus(poll);
                return (
                  <tr 
                    key={poll.id} 
                    className="hover:bg-muted/30 transition-colors"
                    data-testid={`poll-row-${poll.id}`}
                  >
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-foreground">{poll.title}</div>
                        <div className="text-sm text-muted-foreground">#{poll.id.slice(-8).toUpperCase()}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge 
                        variant={status.variant}
                        className="cursor-pointer"
                        onClick={() => togglePollStatus(poll)}
                        data-testid={`badge-status-${poll.id}`}
                      >
                        {status.text}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      <div>
                        {new Date(poll.startAt).toLocaleDateString('ru-RU')} - {new Date(poll.endAt).toLocaleDateString('ru-RU')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-foreground">{poll.ballotCount}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => onEditPoll(poll.id)}
                          data-testid={`button-edit-${poll.id}`}
                          title="Редактировать"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-results-${poll.id}`}
                          title="Просмотр результатов"
                        >
                          <BarChart3 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-download-${poll.id}`}
                          title="Скачать результаты"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDeletePoll(poll)}
                          disabled={deletePollMutation.isPending}
                          data-testid={`button-delete-${poll.id}`}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          title="Удалить голосование"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {filteredPolls.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            {searchTerm ? "Голосования не найдены" : "Нет созданных голосований"}
          </div>
        )}
      </CardContent>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={pollToDelete !== null} onOpenChange={() => setPollToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить голосование?</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить голосование{" "}
              <strong>"{pollToDelete?.title}"</strong>?
              <br/><br/>
              Это действие необратимо и удалит все связанные данные:
              <ul className="mt-2 ml-4 list-disc">
                <li>Варианты ответов</li>
                <li>Все бюллетени голосов</li>
                <li>Результаты голосования</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="dialog-cancel-delete">
              Отмена
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeletePoll}
              disabled={deletePollMutation.isPending}
              data-testid="dialog-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletePollMutation.isPending ? "Удаление..." : "Удалить"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
