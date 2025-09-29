import { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MarkdownRenderer } from './markdown-renderer';
import { Eye, Edit, HelpCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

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
          
          <div className="flex items-center gap-2">
            <details className="relative">
              <summary className="cursor-pointer">
                <Button variant="ghost" size="sm" className="flex items-center gap-1">
                  <HelpCircle className="w-4 h-4" />
                  Справка
                </Button>
              </summary>
              <Card className="absolute right-0 top-8 z-10 w-80 shadow-lg">
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-2">Поддерживаемый Markdown:</h4>
                  <div className="text-sm">
                    <MarkdownRenderer content={markdownHelp} className="prose-sm" />
                  </div>
                </CardContent>
              </Card>
            </details>
          </div>
        </div>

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