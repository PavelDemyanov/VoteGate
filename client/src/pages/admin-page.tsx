import { useState } from "react";
import { PollsList } from "@/components/admin/polls-list";
import { PollForm } from "@/components/admin/poll-form";
import { ResultsView } from "@/components/admin/results-view";
import { AuditLogViewer } from "@/components/admin/audit-log";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Plus, Settings, BarChart3, FileText, History, LogOut } from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"polls" | "results" | "reports" | "audit">("polls");
  const [showPollForm, setShowPollForm] = useState(false);
  const [selectedPollId, setSelectedPollId] = useState<string | null>(null);
  const { logoutMutation, user } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  if (showPollForm) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-foreground">
                {selectedPollId ? "Редактировать голосование" : "Создать голосование"}
              </h1>
              <Button 
                variant="outline" 
                onClick={() => setShowPollForm(false)}
                data-testid="button-close-poll-form"
              >
                Отмена
              </Button>
            </div>
          </div>
        </header>
        
        <main className="container mx-auto px-4 py-8">
          <PollForm 
            pollId={selectedPollId}
            onComplete={() => {
              setShowPollForm(false);
              setSelectedPollId(null);
            }}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container mx-auto px-4 py-4">
          {/* Мобильная версия */}
          <div className="md:hidden space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <Settings className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground">Панель администратора</h1>
                  <p className="text-xs text-muted-foreground">Управление голосованиями</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                data-testid="button-logout"
                className="min-w-[44px] min-h-[44px]"
                aria-label="Выйти из системы"
                title="Выйти из системы"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Button 
                onClick={() => setShowPollForm(true)}
                data-testid="button-create-poll"
                size="sm"
                className="flex-1 min-h-[44px] touch-manipulation"
                style={{ touchAction: 'manipulation' }}
              >
                <Plus className="w-4 h-4 mr-1" />
                Новое голосование
              </Button>
              <span className="text-xs text-muted-foreground whitespace-nowrap">Привет, {user?.username}</span>
            </div>
          </div>

          {/* Десктопная версия */}
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-primary rounded-md flex items-center justify-center">
                <Settings className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Панель администратора</h1>
                <p className="text-sm text-muted-foreground">Управление голосованиями</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Button 
                onClick={() => setShowPollForm(true)}
                data-testid="button-create-poll"
              >
                <Plus className="w-4 h-4 mr-2" />
                Новое голосование
              </Button>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Привет, {user?.username}</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleLogout}
                  data-testid="button-logout"
                  className="min-w-[44px] min-h-[44px]"
                  aria-label="Выйти из системы"
                  title="Выйти из системы"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="container mx-auto px-4">
          {/* Мобильная навигация */}
          <div className="md:hidden grid grid-cols-4 gap-1">
            <button 
              className={`px-2 py-3 text-xs font-medium border-b-2 transition-colors flex flex-col items-center gap-1 ${
                activeTab === "polls" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("polls")}
              data-testid="tab-polls"
            >
              <Settings className="w-4 h-4" />
              <span>Голосования</span>
            </button>
            <button 
              className={`px-2 py-3 text-xs font-medium border-b-2 transition-colors flex flex-col items-center gap-1 ${
                activeTab === "results" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("results")}
              data-testid="tab-results"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Результаты</span>
            </button>
            <button 
              className={`px-2 py-3 text-xs font-medium border-b-2 transition-colors flex flex-col items-center gap-1 ${
                activeTab === "reports" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("reports")}
              data-testid="tab-reports"
            >
              <FileText className="w-4 h-4" />
              <span>Отчёты</span>
            </button>
            <button 
              className={`px-2 py-3 text-xs font-medium border-b-2 transition-colors flex flex-col items-center gap-1 ${
                activeTab === "audit" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("audit")}
              data-testid="tab-audit"
            >
              <History className="w-4 h-4" />
              <span>Аудит</span>
            </button>
          </div>

          {/* Десктопная навигация */}
          <div className="hidden md:flex space-x-8">
            <button 
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "polls" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("polls")}
              data-testid="tab-polls"
            >
              <Settings className="w-4 h-4 mr-2 inline" />
              Голосования
            </button>
            <button 
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "results" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("results")}
              data-testid="tab-results"
            >
              <BarChart3 className="w-4 h-4 mr-2 inline" />
              Результаты
            </button>
            <button 
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "reports" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("reports")}
              data-testid="tab-reports"
            >
              <FileText className="w-4 h-4 mr-2 inline" />
              Отчёты
            </button>
            <button 
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "audit" 
                  ? "text-primary border-primary" 
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
              onClick={() => setActiveTab("audit")}
              data-testid="tab-audit"
            >
              <History className="w-4 h-4 mr-2 inline" />
              Аудит
            </button>
          </div>
        </div>
      </nav>

      {/* Admin Content */}
      <main className="container mx-auto px-4 py-8">
        {activeTab === "polls" && (
          <PollsList 
            onEditPoll={(pollId) => {
              setSelectedPollId(pollId);
              setShowPollForm(true);
            }}
          />
        )}
        
        {activeTab === "results" && (
          <ResultsView />
        )}
        
        {activeTab === "reports" && (
          <div className="bg-card rounded-lg shadow-sm border border-border p-8 text-center">
            <h3 className="text-lg font-semibold text-foreground mb-2">Отчёты</h3>
            <p className="text-muted-foreground">Функция генерации PDF отчётов будет доступна в следующей версии</p>
          </div>
        )}
        
        {activeTab === "audit" && (
          <AuditLogViewer />
        )}
      </main>
    </div>
  );
}
