import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { WelcomeModal } from "@/components/voting/welcome-modal";
import { RegistrationForm } from "@/components/voting/registration-form";
import { VotingInterface } from "@/components/voting/voting-interface";
import { ConfirmationScreen } from "@/components/voting/confirmation-screen";
import { TimerDisplay } from "@/components/voting/timer-display";
import { VotingData, Poll } from "@shared/schema";
import { useLocation, useSearch } from "wouter";

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState<"welcome" | "registration" | "voting" | "confirmation">("welcome");
  const [votingData, setVotingData] = useState<Partial<VotingData>>({});
  const [ballotIds, setBallotIds] = useState<string[]>([]);
  const [accessCode, setAccessCode] = useState<string>("");
  const [selectedPollId, setSelectedPollId] = useState<string | null>(null);
  const [location, setLocation] = useLocation();
  const searchParams = useSearch();

  // Получаем активные опросы для fallback
  const { data: activePolls = [] } = useQuery<Poll[]>({
    queryKey: ["/api/polls/active"],
  });

  // Восстановление selectedPollId из URL при загрузке с fallback
  useEffect(() => {
    const urlParams = new URLSearchParams(searchParams);
    const pollIdFromUrl = urlParams.get('pollId');
    const stepFromUrl = urlParams.get('step');
    
    if (pollIdFromUrl) {
      // Проверяем что pollId существует среди активных
      const pollExists = activePolls.some(poll => poll.id === pollIdFromUrl);
      if (pollExists) {
        setSelectedPollId(pollIdFromUrl);
      } else if (activePolls.length > 0) {
        // Fallback к первому активному опросу если указанный не найден
        setSelectedPollId(activePolls[0].id);
      }
    } else if (stepFromUrl && ['registration', 'voting', 'confirmation'].includes(stepFromUrl) && activePolls.length > 0) {
      // Auto-select первый опрос если step требует pollId но он отсутствует
      setSelectedPollId(activePolls[0].id);
    }
    
    // Для deep links с валидным step - переходим только если есть pollId и данные
    if (stepFromUrl && ['registration', 'voting', 'confirmation'].includes(stepFromUrl)) {
      // Проверяем что pollId установлен (либо из URL, либо fallback)
      const finalPollId = pollIdFromUrl && activePolls.some(poll => poll.id === pollIdFromUrl) 
        ? pollIdFromUrl 
        : (activePolls.length > 0 ? activePolls[0].id : null);
      
      if (finalPollId) {
        // Для voting и confirmation нужны данные регистрации - редирект к registration
        if (stepFromUrl === 'voting' && !votingData.firstName) {
          setCurrentStep('registration');
        } else if (stepFromUrl === 'confirmation' && (!ballotIds.length || !accessCode)) {
          setCurrentStep('registration');
        } else {
          setCurrentStep(stepFromUrl as any);
        }
      }
    }
  }, [searchParams, activePolls, votingData.firstName, ballotIds.length, accessCode]);

  // Обновление URL при смене состояния
  useEffect(() => {
    const params = new URLSearchParams();
    
    if (selectedPollId) {
      params.set('pollId', selectedPollId);
    }
    
    if (currentStep !== 'welcome') {
      params.set('step', currentStep);
    }
    
    const newUrl = params.toString() ? `/?${params.toString()}` : '/';
    
    if (location !== newUrl) {
      // Обновляем URL без перезагрузки страницы
      window.history.replaceState(null, '', newUrl);
    }
  }, [selectedPollId, currentStep, location]);

  const handleStartVoting = (pollId: string) => {
    setSelectedPollId(pollId);
    setCurrentStep("registration");
  };

  const handleRegistrationComplete = (data: VotingData) => {
    setVotingData(data);
    setCurrentStep("voting");
  };

  const handleVotingComplete = (submittedBallotIds: string[], accessCode: string) => {
    setBallotIds(submittedBallotIds);
    setAccessCode(accessCode);
    setCurrentStep("confirmation");
  };

  const handleBackToRegistration = () => {
    setCurrentStep("registration");
  };

  const handleReturnHome = () => {
    // Очищаем localStorage для текущего опроса при возврате
    if (selectedPollId) {
      try {
        localStorage.removeItem(`registrationForm_${selectedPollId}`);
      } catch (error) {
        console.warn('Failed to clear localStorage on home return:', error);
      }
    }
    
    setCurrentStep("welcome");
    setVotingData({});
    setBallotIds([]);
    setAccessCode("");
    setSelectedPollId(null);
    // Очищаем URL
    setLocation('/');
  };

  if (currentStep === "welcome") {
    return <WelcomeModal onStartVoting={handleStartVoting} />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-primary-foreground" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Электронное голосование</h1>
                <p className="text-sm text-muted-foreground">Собственники машиномест</p>
              </div>
            </div>
            
            <TimerDisplay pollId={selectedPollId || undefined} />
          </div>
          
          {/* Progress Indicator */}
          <div className="mt-4">
            <div className="h-1 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ 
                  width: currentStep === "registration" ? "33%" : 
                         currentStep === "voting" ? "66%" : "100%" 
                }}
              />
            </div>
            <div className="flex justify-between mt-2 text-sm">
              <span className={`font-medium ${currentStep === "registration" ? "text-primary" : "text-muted-foreground"}`}>
                1. Регистрация
              </span>
              <span className={`font-medium ${currentStep === "voting" ? "text-primary" : "text-muted-foreground"}`}>
                2. Голосование
              </span>
              <span className={`font-medium ${currentStep === "confirmation" ? "text-primary" : "text-muted-foreground"}`}>
                3. Подтверждение
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {currentStep === "registration" && (
          selectedPollId ? (
            <RegistrationForm 
              pollId={selectedPollId}
              onComplete={handleRegistrationComplete} 
              onBack={handleReturnHome}
            />
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">Загрузка активных опросов...</p>
              {activePolls.length === 0 && (
                <p className="text-destructive">Нет доступных опросов для регистрации.</p>
              )}
            </div>
          )
        )}
        
        {currentStep === "voting" && (
          selectedPollId ? (
            <VotingInterface 
              pollId={selectedPollId}
              votingData={votingData as VotingData}
              onComplete={handleVotingComplete}
              onBack={handleBackToRegistration}
            />
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">Загрузка опроса для голосования...</p>
              {activePolls.length === 0 && (
                <p className="text-destructive">Нет доступных опросов для голосования.</p>
              )}
            </div>
          )
        )}
        
        {currentStep === "confirmation" && (
          <ConfirmationScreen 
            votingData={votingData as VotingData}
            ballotIds={ballotIds}
            accessCode={accessCode}
            onReturnHome={handleReturnHome}
          />
        )}
      </main>
    </div>
  );
}
