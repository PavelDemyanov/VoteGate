import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatPhoneNumber } from "@/lib/phone-validation";
import { Search, Eye, EyeOff, User, Users, X } from "lucide-react";
import type { Poll, Ballot, BallotChoice } from "@shared/schema";

interface PersonalBallot extends Ballot {
  choices: Array<BallotChoice & { optionText: string }>;
}

interface PublicResults {
  totalBallots: number;
  totalOwners: number;
  optionCounts: Array<{ optionId: string; count: number; text: string }>;
  ballotDetails: Array<{
    id: string;
    lastName: string;
    firstName: string; 
    middleName: string | null;
    phone: string;
    parkingSpace: number;
    isPublic: boolean;
    choices: Array<{ optionId: string; optionText: string }>;
  }>;
}

interface ResultsViewerProps {
  poll: Poll;
  onClose: () => void;
}

export function ResultsViewer({ poll, onClose }: ResultsViewerProps) {
  const [accessCode, setAccessCode] = useState("");
  const [personalResults, setPersonalResults] = useState<PersonalBallot[] | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { toast } = useToast();

  // Lookup personal results by access code
  const codeLookupMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", `/api/polls/${poll.id}/code-lookup`, {
        accessCode: code
      });
      return response.json();
    },
    onSuccess: (data) => {
      setPersonalResults(data.ballots);
      setShowResults(true);
      toast({
        title: "Результаты найдены",
        description: `Найдено бюллетеней: ${data.ballots.length}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Код не найден",
        description: "Код доступа не найден или недействителен",
        variant: "destructive",
      });
    },
  });

  // Get public results
  const { data: publicResults } = useQuery<PublicResults>({
    queryKey: ["/api/polls", poll.id, "public-results"],
    enabled: showResults,
  });

  const handleCodeLookup = () => {
    if (!accessCode.trim()) {
      toast({
        title: "Введите код доступа",
        description: "Необходимо ввести код доступа для поиска результатов",
        variant: "destructive",
      });
      return;
    }

    codeLookupMutation.mutate(accessCode);
  };

  const formatPhone = (phoneStr: string) => {
    try {
      return formatPhoneNumber(phoneStr);
    } catch {
      return phoneStr;
    }
  };

  const getOptionPercentage = (count: number) => {
    if (!publicResults?.totalBallots || publicResults.totalBallots === 0) return 0;
    return Math.round((count / publicResults.totalBallots) * 100);
  };

  if (!showResults) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Просмотр результатов
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground">
              Код доступа
            </label>
            <Input
              type="text"
              placeholder="XXXX-XXXX"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleCodeLookup()}
              data-testid="input-access-code-lookup"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Введите код доступа, полученный после голосования
            </p>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={handleCodeLookup}
              disabled={codeLookupMutation.isPending}
              className="flex-1"
              data-testid="button-lookup-results"
            >
              {codeLookupMutation.isPending ? "Поиск..." : "Найти результаты"}
            </Button>
            <Button 
              variant="secondary"
              onClick={onClose}
              data-testid="button-close-results"
            >
              Отмена
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl md:text-2xl font-bold">Результаты голосования</h2>
        <Button 
          variant="outline" 
          onClick={onClose} 
          data-testid="button-close-results"
          className="ml-2 md:ml-4 px-3 md:px-6 py-2 border-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <X className="w-4 h-4 mr-1 md:mr-2" />
          <span className="hidden sm:inline">Закрыть</span>
          <span className="sm:hidden">×</span>
        </Button>
      </div>

      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="personal" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Личные
          </TabsTrigger>
          <TabsTrigger value="public" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Общие
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ваши бюллетени</CardTitle>
            </CardHeader>
            <CardContent>
              {personalResults && personalResults.length > 0 ? (
                <div className="space-y-4">
                  {personalResults.map((ballot) => (
                    <div key={ballot.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start gap-2 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <h4 className="font-medium text-sm md:text-base break-words">
                            {ballot.firstName} {ballot.lastName} {ballot.middleName}
                          </h4>
                          <p className="text-xs md:text-sm text-muted-foreground mt-1">
                            Телефон: {formatPhone(ballot.phone)}
                          </p>
                          <p className="text-xs md:text-sm text-muted-foreground">
                            Парковочное место: {ballot.parkingSpace}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          {ballot.isPublic ? (
                            <Badge variant="default" className="flex items-center gap-1 text-xs">
                              <Eye className="w-3 h-3" />
                              Публично
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="flex items-center gap-1 text-xs">
                              <EyeOff className="w-3 h-3" />
                              Приватно
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <h5 className="text-xs md:text-sm font-medium mb-2 text-muted-foreground">
                          Выбранные варианты:
                        </h5>
                        <div className="space-y-1">
                          {ballot.choices.map((choice) => (
                            <div key={choice.id} className="text-xs md:text-sm bg-muted rounded px-2 py-1 break-words">
                              • {choice.optionText}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">Бюллетени не найдены</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="public" className="space-y-4">
          {publicResults && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Общая статистика</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{publicResults.totalBallots}</div>
                      <div className="text-sm text-muted-foreground">Всего бюллетеней</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{publicResults.optionCounts.length}</div>
                      <div className="text-sm text-muted-foreground">Вариантов голосования</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{publicResults.totalOwners}</div>
                      <div className="text-sm text-muted-foreground">Собственников</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Результаты по вариантам</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {publicResults.optionCounts.map((option) => (
                      <div key={option.optionId} className="space-y-2">
                        <div className="flex justify-between items-start gap-2 flex-wrap">
                          <span className="font-medium text-sm md:text-base break-words min-w-0 flex-1">
                            {option.text}
                          </span>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-sm text-muted-foreground whitespace-nowrap">
                              {option.count} голосов
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {getOptionPercentage(option.count)}%
                            </Badge>
                          </div>
                        </div>
                        <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                          <div 
                            className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${getOptionPercentage(option.count)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Детализация по участникам</CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Мобильная версия */}
                  <div className="md:hidden space-y-4">
                    {publicResults.ballotDetails.map((ballot) => (
                      <div key={ballot.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-sm break-words">
                              {ballot.lastName} {ballot.firstName} {ballot.middleName}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Телефон: {ballot.phone}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Место: {ballot.parkingSpace || "***"}
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {ballot.isPublic ? (
                              <Badge variant="default" className="flex items-center gap-1 text-xs">
                                <Eye className="w-3 h-3" />
                                Публично
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="flex items-center gap-1 text-xs">
                                <EyeOff className="w-3 h-3" />
                                Приватно
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-muted-foreground mb-1">
                            Выбранные варианты:
                          </div>
                          <div className="space-y-1">
                            {ballot.choices.map((choice, index) => (
                              <div key={index} className="text-xs bg-muted rounded px-2 py-1 break-words">
                                {choice.optionText}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Десктопная версия */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">ФИО</TableHead>
                          <TableHead className="text-right">Телефон</TableHead>
                          <TableHead className="text-right">Место</TableHead>
                          <TableHead className="text-right">Выбранные варианты</TableHead>
                          <TableHead className="text-right">Статус</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {publicResults.ballotDetails.map((ballot) => (
                          <TableRow key={ballot.id}>
                            <TableCell className="text-right">
                              {ballot.lastName} {ballot.firstName} {ballot.middleName}
                            </TableCell>
                            <TableCell className="text-right">{ballot.phone}</TableCell>
                            <TableCell className="text-right">{ballot.parkingSpace || "***"}</TableCell>
                            <TableCell className="text-right">
                              <div className="space-y-1">
                                {ballot.choices.map((choice, index) => (
                                  <div key={index} className="text-xs">
                                    {choice.optionText}
                                  </div>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              {ballot.isPublic ? (
                                <Badge variant="default" className="flex items-center gap-1">
                                  <Eye className="w-3 h-3" />
                                  Публично
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="flex items-center gap-1">
                                  <EyeOff className="w-3 h-3" />
                                  Приватно
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}