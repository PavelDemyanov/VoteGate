import { useState } from "react";
import { WelcomeModal } from "@/components/voting/welcome-modal";
import { RegistrationForm } from "@/components/voting/registration-form";
import { VotingInterface } from "@/components/voting/voting-interface";
import { ConfirmationScreen } from "@/components/voting/confirmation-screen";
import { TimerDisplay } from "@/components/voting/timer-display";
import { VotingData } from "@shared/schema";

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState<"welcome" | "registration" | "voting" | "confirmation">("welcome");
  const [votingData, setVotingData] = useState<Partial<VotingData>>({});
  const [ballotIds, setBallotIds] = useState<string[]>([]);
  const [accessCode, setAccessCode] = useState<string>("");

  const handleStartVoting = () => {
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
    setCurrentStep("welcome");
    setVotingData({});
    setBallotIds([]);
    setAccessCode("");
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
            
            <TimerDisplay />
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
          <RegistrationForm 
            onComplete={handleRegistrationComplete} 
            onBack={handleReturnHome}
          />
        )}
        
        {currentStep === "voting" && (
          <VotingInterface 
            votingData={votingData as VotingData}
            onComplete={handleVotingComplete}
            onBack={handleBackToRegistration}
          />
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
