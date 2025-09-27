import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Search, Download, Filter, BarChart3, Users, FileText } from "lucide-react";
import type { Poll, Ballot, BallotChoice, PollOption } from "@shared/schema";

interface PollWithStats extends Poll {
  ballotCount: number;
}

interface BallotWithChoices extends Ballot {
  choices: BallotChoice[];
}

interface PollResults {
  totalBallots: number;
  totalOwners: number;
  optionCounts: Array<{ optionId: string; count: number; text: string }>;
  ballots: BallotWithChoices[];
}

export function ResultsView() {
  const [selectedPollId, setSelectedPollId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [parkingSpaceFilter, setParkingSpaceFilter] = useState("");

  const { data: polls = [] } = useQuery<PollWithStats[]>({
    queryKey: ["/api/admin/polls"],
  });

  const { data: results, isLoading: resultsLoading } = useQuery<PollResults>({
    queryKey: ["/api/admin/polls", selectedPollId, "results"],
    enabled: !!selectedPollId,
  });

  const { data: pollDetails } = useQuery<Poll & { options: PollOption[] }>({
    queryKey: ["/api/polls", selectedPollId, "details"],
    enabled: !!selectedPollId,
  });

  const filteredBallots = results?.ballots.filter(ballot => {
    const matchesSearch = 
      ballot.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ballot.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ballot.middleName && ballot.middleName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesPhone = !phoneFilter || ballot.phone.includes(phoneFilter);
    const matchesParkingSpace = !parkingSpaceFilter || ballot.parkingSpace.toString().includes(parkingSpaceFilter);
    
    return matchesSearch && matchesPhone && matchesParkingSpace;
  }) || [];

  const exportResults = () => {
    if (!results || !pollDetails) return;

    const csvData = [
      ['ФИО', 'Телефон', 'Машиноместо', 'Дата подачи', 'Выбранные варианты'],
      ...filteredBallots.map(ballot => {
        const fullName = `${ballot.lastName} ${ballot.firstName} ${ballot.middleName || ''}`.trim();
        const selectedOptions = ballot.choices
          .map(choice => {
            const option = pollDetails.options.find(opt => opt.id === choice.optionId);
            return option?.text || '';
          })
          .filter(Boolean)
          .join('; ');
        
        return [
          fullName,
          ballot.phone,
          ballot.parkingSpace.toString(),
          new Date(ballot.submittedAt || Date.now()).toLocaleString('ru-RU'),
          selectedOptions
        ];
      })
    ];

    const csvContent = csvData
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `poll-results-${selectedPollId}-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getOptionPercentage = (count: number) => {
    if (!results || results.totalBallots === 0) return 0;
    return Math.round((count / results.totalBallots) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Poll Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Результаты голосования
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Select value={selectedPollId} onValueChange={setSelectedPollId}>
                  <SelectTrigger data-testid="select-poll">
                    <SelectValue placeholder="Выберите голосование для просмотра результатов" />
                  </SelectTrigger>
                  <SelectContent>
                    {polls.map(poll => (
                      <SelectItem key={poll.id} value={poll.id}>
                        {poll.title} ({poll.ballotCount} бюллетеней)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedPollId && (
                <Button onClick={exportResults} data-testid="button-export-results">
                  <Download className="w-4 h-4 mr-2" />
                  Экспорт CSV
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedPollId && (
        <Tabs defaultValue="summary" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="summary" data-testid="tab-summary">
              <BarChart3 className="w-4 h-4 mr-2" />
              Сводка
            </TabsTrigger>
            <TabsTrigger value="ballots" data-testid="tab-ballots">
              <FileText className="w-4 h-4 mr-2" />
              Бюллетени
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <Users className="w-4 h-4 mr-2" />
              Аналитика
            </TabsTrigger>
          </TabsList>

          <TabsContent value="summary">
            {resultsLoading ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <p>Загрузка результатов...</p>
                </CardContent>
              </Card>
            ) : results ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Summary Stats */}
                <Card>
                  <CardHeader>
                    <CardTitle>Общая статистика</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Всего бюллетеней:</span>
                      <span className="text-2xl font-bold text-foreground" data-testid="text-total-ballots">
                        {results.totalBallots}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Собственников:</span>
                      <span className="text-xl font-semibold text-foreground" data-testid="text-total-owners">
                        {results.totalOwners}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Вариантов голосования:</span>
                      <span className="text-xl font-semibold text-foreground">
                        {pollDetails?.options.length || 0}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-muted-foreground">Период голосования:</span>
                      <div className="text-sm text-foreground">
                        {pollDetails && (
                          <>
                            <div>с {new Date(pollDetails.startAt).toLocaleDateString('ru-RU')}</div>
                            <div>по {new Date(pollDetails.endAt).toLocaleDateString('ru-RU')}</div>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Results by Option */}
                <Card>
                  <CardHeader>
                    <CardTitle>Результаты по вариантам</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {results.optionCounts.map(option => (
                      <div key={option.optionId} className="space-y-2" data-testid={`option-result-${option.optionId}`}>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-foreground truncate flex-1 mr-2">
                            {option.text}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                              {option.count} голосов
                            </span>
                            <Badge variant="outline">
                              {getOptionPercentage(option.count)}%
                            </Badge>
                          </div>
                        </div>
                        <Progress value={getOptionPercentage(option.count)} className="h-2" />
                      </div>
                    ))}
                    
                    {results.optionCounts.length === 0 && (
                      <p className="text-center text-muted-foreground py-4">
                        Пока нет голосов
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="ballots">
            <Card>
              <CardHeader>
                <div className="space-y-4">
                  <CardTitle>Детальный список бюллетеней</CardTitle>
                  
                  {/* Мобильные фильтры */}
                  <div className="md:hidden space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Поиск по ФИО..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                        data-testid="input-search-ballots"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        placeholder="Телефон"
                        value={phoneFilter}
                        onChange={(e) => setPhoneFilter(e.target.value)}
                        data-testid="input-filter-phone"
                      />
                      <Input
                        placeholder="№ места"
                        value={parkingSpaceFilter}
                        onChange={(e) => setParkingSpaceFilter(e.target.value)}
                        data-testid="input-filter-parking-space"
                      />
                    </div>
                  </div>

                  {/* Десктопные фильтры */}
                  <div className="hidden md:flex items-center justify-between">
                    <div></div>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="Поиск по ФИО..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 w-64"
                          data-testid="input-search-ballots"
                        />
                      </div>
                      <Input
                        placeholder="Телефон"
                        value={phoneFilter}
                        onChange={(e) => setPhoneFilter(e.target.value)}
                        className="w-32"
                        data-testid="input-filter-phone"
                      />
                      <Input
                        placeholder="№ места"
                        value={parkingSpaceFilter}
                        onChange={(e) => setParkingSpaceFilter(e.target.value)}
                        className="w-24"
                        data-testid="input-filter-parking-space"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Мобильная версия - карточки */}
                <div className="md:hidden space-y-3 p-4">
                  {filteredBallots.map((ballot) => (
                    <Card 
                      key={ballot.id} 
                      className="shadow-sm border"
                      data-testid={`ballot-card-${ballot.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          {/* ФИО и номер места */}
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-foreground truncate">
                                {`${ballot.lastName} ${ballot.firstName} ${ballot.middleName || ''}`.trim()}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {new Date(ballot.submittedAt || Date.now()).toLocaleDateString('ru-RU')}
                              </p>
                            </div>
                            <Badge variant="outline" className="ml-2 flex-shrink-0">
                              Место №{ballot.parkingSpace}
                            </Badge>
                          </div>
                          
                          {/* Телефон */}
                          <div>
                            <p className="text-xs text-muted-foreground">Телефон:</p>
                            <p className="text-sm font-mono text-foreground">{ballot.phone}</p>
                          </div>
                          
                          {/* Выбранные варианты */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-2">Выбранные варианты:</p>
                            <div className="flex flex-wrap gap-1">
                              {ballot.choices.map(choice => {
                                const option = pollDetails?.options.find(opt => opt.id === choice.optionId);
                                return option ? (
                                  <Badge 
                                    key={choice.id} 
                                    variant={option.isNullifying ? "destructive" : "default"}
                                    className="text-xs"
                                  >
                                    {option.text}
                                  </Badge>
                                ) : null;
                              })}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Десктопная версия - таблица */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          ФИО
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Телефон
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Машиноместо
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Дата подачи
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Выбранные варианты
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBallots.map((ballot) => (
                        <tr 
                          key={ballot.id} 
                          className="hover:bg-muted/30 transition-colors"
                          data-testid={`ballot-row-${ballot.id}`}
                        >
                          <td className="px-6 py-4">
                            <div className="font-medium text-foreground">
                              {`${ballot.lastName} ${ballot.firstName} ${ballot.middleName || ''}`.trim()}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-foreground font-mono">
                              {ballot.phone}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="outline">
                              {ballot.parkingSpace}
                            </Badge>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-muted-foreground">
                              {new Date(ballot.submittedAt || Date.now()).toLocaleString('ru-RU')}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              {ballot.choices.map(choice => {
                                const option = pollDetails?.options.find(opt => opt.id === choice.optionId);
                                return option ? (
                                  <Badge 
                                    key={choice.id} 
                                    variant={option.isNullifying ? "destructive" : "default"}
                                    className="mr-1"
                                  >
                                    {option.text}
                                  </Badge>
                                ) : null;
                              })}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {filteredBallots.length === 0 && results && (
                  <div className="p-8 text-center text-muted-foreground">
                    {searchTerm || phoneFilter || parkingSpaceFilter 
                      ? "Бюллетени не найдены по заданным фильтрам"
                      : "Пока нет поданных бюллетеней"
                    }
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Статистика по времени</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center text-muted-foreground">
                      <p>Детальная аналитика по времени подачи голосов будет доступна в следующей версии</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Участие по машиноместам</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center text-muted-foreground">
                      <p>Графическое представление участия по диапазонам машиномест будет доступно в следующей версии</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {!selectedPollId && (
        <Card>
          <CardContent className="p-8 text-center">
            <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Выберите голосование</h3>
            <p className="text-muted-foreground">
              Выберите голосование из списка выше для просмотра детальных результатов
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
