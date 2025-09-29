import { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MarkdownRenderer } from './markdown-renderer';
import { Eye, Edit, HelpCircle, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  'data-testid'?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Введите текст...",
  rows = 4,
  className,
  'data-testid': dataTestId,
}: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [showHelp, setShowHelp] = useState(false);

  const markdownHelp = `
**Жирный текст**
*Курсив*

# Заголовок 1
## Заголовок 2
### Заголовок 3

- Пункт списка
- Другой пункт

1. Нумерованный список
2. Второй пункт

> Цитата

\`код\`

---

[Ссылка](http://example.com)
  `;

  return (
    <div className={className}>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "edit" | "preview")}>
        <div className="flex items-center justify-between mb-2">
          <TabsList className="grid w-auto grid-cols-2">
            <TabsTrigger value="edit" className="flex items-center gap-2">
              <Edit className="w-4 h-4" />
              Редактирование
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Предпросмотр
            </TabsTrigger>
          </TabsList>
          
          <Button 
            type="button"
            variant="ghost" 
            size="sm" 
            onClick={() => setShowHelp(!showHelp)}
            className="flex items-center gap-1"
          >
            <HelpCircle className="w-4 h-4" />
            Справка
          </Button>
        </div>

        {showHelp && (
          <Card className="mb-4 border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Поддерживаемый Markdown</CardTitle>
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowHelp(false)}
                  className="h-auto p-1"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-sm">
                <MarkdownRenderer content={markdownHelp} />
              </div>
            </CardContent>
          </Card>
        )}

        <TabsContent value="edit" className="mt-0">
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            className="min-h-[120px] font-mono"
            data-testid={dataTestId}
          />
        </TabsContent>

        <TabsContent value="preview" className="mt-0">
          <div className="min-h-[120px] border rounded-md p-3 bg-muted/20">
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <div className="text-muted-foreground italic">
                Введите текст для предпросмотра...
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}