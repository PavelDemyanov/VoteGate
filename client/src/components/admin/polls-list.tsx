import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Search, Edit2, BarChart3, Download, Eye } from "lucide-react";
import type { Poll } from "@shared/schema";

interface PollsListProps {
  onEditPoll: (pollId: string) => void;
}

interface PollWithStats extends Poll {
  ballotCount: number;
}

export function PollsList({ onEditPoll }: PollsListProps) {
  const [searchTerm, setSearchTerm] = useState("");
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

  const filteredPolls = polls.filter(poll =>
    poll.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const togglePollStatus = (poll: Poll) => {
    updatePollMutation.mutate({
      id: poll.id,
      updates: { isActive: !poll.isActive },
    });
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
        <div className="overflow-x-auto">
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
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-results-${poll.id}`}
                        >
                          <BarChart3 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-download-${poll.id}`}
                        >
                          <Download className="w-4 h-4" />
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
    </Card>
  );
}
