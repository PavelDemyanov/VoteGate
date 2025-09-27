import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VotingData } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";
import { CheckCircle, Download, Home } from "lucide-react";

interface ConfirmationScreenProps {
  votingData: VotingData;
  ballotIds: string[];
  accessCode: string;
  onReturnHome: () => void;
}

export function ConfirmationScreen({ votingData, ballotIds, accessCode, onReturnHome }: ConfirmationScreenProps) {
  const currentTime = new Date();

  const handleDownloadReceipt = () => {
    // Create a simple text receipt
    const receiptData = `
КВИТАНЦИЯ О ГОЛОСОВАНИИ
======================

Время подачи: ${currentTime.toLocaleString('ru-RU')}
Голосующий: ${votingData.lastName} ${votingData.firstName} ${votingData.middleName || ''}
Телефон: ${votingData.phone}
Машиноместа: ${votingData.parkingSpaces.join(', ')}

КОД ДЛЯ ПРОСМОТРА РЕЗУЛЬТАТОВ: ${accessCode}

Всего создано бюллетеней: ${ballotIds.length}

ВАЖНО: Сохраните этот код! Он понадобится для просмотра результатов голосования.
    `;

    const blob = new Blob([receiptData], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voting-receipt-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Card>
        <CardContent className="p-8 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          
          <h2 className="text-3xl font-bold text-foreground mb-4">Голос принят!</h2>
          <p className="text-muted-foreground mb-8">Ваш голос успешно зарегистрирован в системе</p>
          
          {/* Voting Summary */}
          <div className="bg-muted/50 rounded-lg p-6 mb-8 text-left">
            <h3 className="text-lg font-semibold text-foreground mb-4">Сводка голосования</h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground flex-shrink-0">Время подачи:</span>
                <span className="font-medium text-right ml-2" data-testid="text-submission-time">
                  {currentTime.toLocaleString('ru-RU')}
                </span>
              </div>
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground flex-shrink-0">Голосующий:</span>
                <span className="font-medium text-right ml-2" data-testid="text-voter-full-name">
                  {`${votingData.lastName} ${votingData.firstName} ${votingData.middleName || ''}`.trim()}
                </span>
              </div>
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground flex-shrink-0">Машиноместа:</span>
                <span className="font-medium text-right ml-2" data-testid="text-parking-spaces">
                  {votingData.parkingSpaces.join(', ')}
                </span>
              </div>
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground flex-shrink-0">Количество бюллетеней:</span>
                <span className="font-medium text-right ml-2" data-testid="text-ballot-count">
                  {ballotIds.length}
                </span>
              </div>
            </div>
          </div>
          
          {/* Access Code */}
          <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-foreground mb-4 text-center">Код для просмотра результатов</h3>
            <div className="text-center">
              <div className="bg-white dark:bg-black p-4 rounded-lg border-2 border-dashed border-green-300 dark:border-green-700 mb-4">
                <span className="font-mono text-2xl font-bold text-green-600 dark:text-green-400" data-testid="text-access-code">
                  {accessCode}
                </span>
              </div>
              <p className="text-sm text-green-700 dark:text-green-300 font-medium">
                ⚠️ ВАЖНО: Сохраните этот код! Он понадобится для просмотра результатов голосования.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Введите этот код на главной странице в разделе "Посмотреть результаты"
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={handleDownloadReceipt}
              className="flex items-center gap-2"
              data-testid="button-download-receipt"
            >
              <Download className="w-4 h-4" />
              Скачать квитанцию
            </Button>
            <Button 
              variant="secondary"
              onClick={onReturnHome}
              className="flex items-center gap-2"
              data-testid="button-return-home"
            >
              <Home className="w-4 h-4" />
              На главную
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
