import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { VotingData, Poll, PollOption } from "@shared/schema";
import { apiRequest, queryClient, APIError } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Check, AlertTriangle, Info } from "lucide-react";

interface VotingInterfaceProps {
  votingData: VotingData;
  onComplete: (ballotIds: string[], accessCode: string) => void;
  onBack: () => void;
}

export function VotingInterface({ votingData, onComplete, onBack }: VotingInterfaceProps) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState<boolean>(true); // Checkbox for public results
  const { toast } = useToast();

  const { data: activePolls = [] } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
  });

  const activePoll = activePolls[0];

  const { data: pollDetails } = useQuery<Poll & { options: PollOption[] }>({
    queryKey: ["/api/polls", activePoll?.id, "details"],
    enabled: !!activePoll?.id,
  });

  const submitVoteMutation = useMutation({
    mutationFn: async (voteData: VotingData) => {
      const response = await apiRequest("POST", `/api/polls/${activePoll.id}/vote`, voteData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Голос принят!",
        description: `Создано бюллетеней: ${data.ballotCount}`,
      });
      onComplete(data.ballotIds, data.accessCode);
    },
    onError: (error: Error) => {
      let title = "Ошибка при голосовании";
      let description = error.message;
      
      if (error instanceof APIError) {
        description = error.getUserMessage();
        
        // Specific titles for known scenarios
        if (error.status === 409 || error.message.includes('already submitted')) {
          title = "Голос уже подан";
        } else if (error.status === 400 && error.message.includes('not allowed')) {
          title = "Недопустимое машиноместо";
        } else if (error.isNetworkError) {
          title = "Проблемы с сетью";
        }
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const handleOptionChange = (optionId: string, checked: boolean) => {
    const option = pollDetails?.options.find(o => o.id === optionId);
    
    if (option?.isNullifying && checked) {
      // If nullifying option is selected, clear all others
      setSelectedOptions([optionId]);
    } else if (checked) {
      // If regular option is selected, add it (but remove nullifying if present)
      const nullifyingOption = pollDetails?.options.find(o => o.isNullifying);
      setSelectedOptions(prev => {
        const filtered = prev.filter(id => id !== nullifyingOption?.id);
        return [...filtered, optionId];
      });
    } else {
      // Remove option - this works correctly for both regular and nullifying options
      setSelectedOptions(prev => prev.filter(id => id !== optionId));
    }
  };

  const handleSubmit = () => {
    if (selectedOptions.length === 0) {
      toast({
        title: "Выберите варианты",
        description: "Необходимо выбрать хотя бы один вариант для голосования",
        variant: "destructive",
      });
      return;
    }

    const submitData: VotingData = {
      ...votingData,
      selectedOptions,
      isPublic,
    };

    submitVoteMutation.mutate(submitData);
  };

  const nullifyingOption = pollDetails?.options.find(o => o.isNullifying);
  const isNullifyingSelected = nullifyingOption && selectedOptions.includes(nullifyingOption.id);

  if (!pollDetails) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardContent className="p-8 text-center">
            <p>Загрузка данных о голосовании...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardContent className="p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">Голосование</h2>
            <p className="text-muted-foreground">Выберите один или несколько подходящих вариантов</p>
          </div>
          
          {/* Voter Information */}
          <div className="bg-muted/50 rounded-md p-4 mb-8">
            <h3 className="font-semibold text-foreground mb-2">Информация о голосующем</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">ФИО:</span>
                <span className="ml-2 font-medium" data-testid="text-voter-name">
                  {`${votingData.lastName} ${votingData.firstName} ${votingData.middleName || ''}`.trim()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Телефон:</span>
                <span className="ml-2 font-medium" data-testid="text-voter-phone">{votingData.phone}</span>
              </div>
              <div className="md:col-span-2">
                <span className="text-muted-foreground">Машиноместа:</span>
                <span className="ml-2 font-medium" data-testid="text-voter-spaces">
                  {votingData.parkingSpaces.join(", ")}
                </span>
              </div>
            </div>
          </div>

          {/* Voting Question */}
          <div className="mb-8">
            <div className="bg-primary/5 border-l-4 border-primary p-6 rounded-md">
              <h3 className="text-lg font-bold text-foreground mb-3">
                {pollDetails.title}
              </h3>
              <p className="text-foreground">
                {pollDetails.description}
              </p>
            </div>
          </div>

          {/* Voting Options */}
          <div className="space-y-4 mb-8">
            <h3 className="text-lg font-semibold text-foreground">Варианты голосования</h3>
            
            <div className="space-y-3">
              {pollDetails.options
                .filter(option => !option.isNullifying)
                .map((option) => (
                  <label 
                    key={option.id} 
                    className={`flex items-start gap-3 p-4 border border-border rounded-md hover:bg-muted/30 cursor-pointer transition-colors ${
                      isNullifyingSelected ? 'opacity-50' : ''
                    }`}
                  >
                    <Checkbox 
                      checked={selectedOptions.includes(option.id)}
                      onCheckedChange={(checked) => handleOptionChange(option.id, checked as boolean)}
                      className="mt-1"
                      data-testid={`checkbox-option-${option.id}`}
                    />
                    <div className="flex-1">
                      <div className="font-medium text-foreground">{option.text}</div>
                      {option.description && (
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      )}
                    </div>
                  </label>
                ))}

              {/* Nullifying Option */}
              {nullifyingOption && (
                <div className="border-2 border-destructive/30 rounded-md">
                  <label className="flex items-start gap-3 p-4 bg-destructive/5 hover:bg-destructive/10 cursor-pointer transition-colors rounded-md">
                    <Checkbox 
                      checked={selectedOptions.includes(nullifyingOption.id)}
                      onCheckedChange={(checked) => handleOptionChange(nullifyingOption.id, checked as boolean)}
                      className="mt-1 border-destructive data-[state=checked]:bg-destructive"
                      data-testid="checkbox-nullifying-option"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-destructive flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        {nullifyingOption.text}
                      </div>
                      <div className="text-sm text-destructive/80">
                        {nullifyingOption.description || "Выбор данного варианта отменяет все остальные"}
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </div>

            <div className="bg-accent/50 p-4 rounded-md border border-accent">
              <p className="text-sm text-accent-foreground flex items-start gap-2">
                <Info className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                Вы можете выбрать несколько вариантов, кроме случая выбора варианта "Не согласен ни при каких условиях"
              </p>
            </div>

            {/* Privacy Settings */}
            <div className="bg-yellow-50 dark:bg-yellow-950/30 p-4 rounded-md border border-yellow-200 dark:border-yellow-800">
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox 
                  checked={isPublic}
                  onCheckedChange={(checked) => setIsPublic(checked as boolean)}
                  className="mt-0.5"
                  data-testid="checkbox-public-results"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-foreground">
                    Отображать мои результаты публично
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Разрешает другим участникам голосования видеть ваше имя (фамилия и отчество будут скрыты), парковочное место и выбранные варианты. Если отключено - ваши данные полностью будут скрыты звездочками в общих результатах.
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-6 border-t border-border space-y-4">
            {/* Счетчик выбранных вариантов - отдельно для мобильных */}
            <div className="md:hidden text-center">
              <div className="text-sm text-muted-foreground">
                Выбрано вариантов: <span className="font-semibold text-foreground" data-testid="text-selected-count-mobile">{selectedOptions.length}</span>
              </div>
            </div>
            
            {/* Кнопки */}
            <div className="flex justify-between items-center">
              <Button 
                variant="secondary"
                onClick={onBack}
                className="flex items-center gap-2"
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4" />
                Назад
              </Button>
              
              <div className="flex items-center gap-4">
                {/* Счетчик для десктопа */}
                <div className="hidden md:block text-sm text-muted-foreground">
                  Выбрано вариантов: <span className="font-semibold text-foreground" data-testid="text-selected-count">{selectedOptions.length}</span>
                </div>
                <Button 
                  onClick={handleSubmit}
                  disabled={selectedOptions.length === 0 || submitVoteMutation.isPending}
                  className="flex items-center gap-2"
                  data-testid="button-submit-vote"
                >
                  {submitVoteMutation.isPending ? "Отправляем..." : "Отправить голос"}
                  <Check className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
