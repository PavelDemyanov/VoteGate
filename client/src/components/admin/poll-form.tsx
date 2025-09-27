import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertPollSchema, type Poll, type PollOption } from "@shared/schema";
import { z } from "zod";
import { Plus, Trash2, GripVertical, AlertTriangle } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

interface PollFormProps {
  pollId?: string | null;
  onComplete: () => void;
}

const pollFormSchema = z.object({
  title: z.string().min(1, "Название обязательно"),
  description: z.string().optional(),
  welcomeText: z.string().optional(),
  startAt: z.string(),
  endAt: z.string(),
  isActive: z.boolean().default(true),
  countingMode: z.enum(["per_space", "per_owner"]).default("per_space"),
  allowedRanges: z.array(z.object({from: z.number(), to: z.number()})).default([]),
  allowedSpaces: z.array(z.number()).default([]),
  options: z.array(z.object({
    id: z.string().optional(),
    text: z.string().min(1, "Текст варианта обязателен"),
    description: z.string().optional(),
    isNullifying: z.boolean().default(false),
    order: z.number(),
  })).default([]), // Убираем валидацию min(1) - используем state
  allSpacesAllowed: z.boolean().default(false),
  allowedRangesText: z.string().optional(),
  allowedSpacesText: z.string().optional(),
}).refine(
  (data) => {
    // Если "Все машиноместа" не включено, то должны быть указаны диапазоны или отдельные места
    if (!data.allSpacesAllowed) {
      const hasRanges = data.allowedRangesText && data.allowedRangesText.trim().length > 0;
      const hasSpaces = data.allowedSpacesText && data.allowedSpacesText.trim().length > 0;
      return hasRanges || hasSpaces;
    }
    return true;
  },
  {
    message: "Укажите машиноместа или включите 'Все машиноместа'",
    path: ["allowedRangesText"], // Показываем ошибку у первого поля
  }
);

type PollFormData = z.infer<typeof pollFormSchema>;

export function PollForm({ pollId, onComplete }: PollFormProps) {
  const [options, setOptions] = useState<Array<{
    id?: string;
    text: string;
    description: string;
    isNullifying: boolean;
    order: number;
  }>>([]);
  
  const { toast } = useToast();

  // Debug logging for component mount and state changes
  useEffect(() => {
    console.log("🔧 [POLL FORM] Component mounted/updated");
    console.log("🔧 [POLL FORM] pollId:", pollId);
    console.log("🔧 [POLL FORM] options:", options);
  }, [pollId, options]);

  const { data: poll, isLoading } = useQuery<Poll & { options: PollOption[] }>({
    queryKey: ["/api/polls", pollId, "details"],
    enabled: !!pollId,
  });

  const form = useForm<PollFormData>({
    resolver: zodResolver(pollFormSchema),
    defaultValues: {
      title: "",
      description: "",
      welcomeText: "",
      startAt: new Date().toISOString().slice(0, 16),
      endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16), // 7 days from now
      isActive: true,
      countingMode: "per_space",
      allowedRanges: [],
      allowedSpaces: [],
      allSpacesAllowed: false,
      allowedRangesText: "",
      allowedSpacesText: "",
      options: [],
    },
  });

  useEffect(() => {
    if (poll) {
      const formatDate = (date: string | Date) => {
        const d = new Date(date);
        return d.toISOString().slice(0, 16); // Format for datetime-local input
      };

      form.reset({
        title: poll.title,
        description: poll.description ?? "",
        welcomeText: poll.welcomeText ?? "",
        startAt: formatDate(poll.startAt),
        endAt: formatDate(poll.endAt),
        isActive: poll.isActive,
        countingMode: poll.countingMode,
        allowedRanges: poll.allowedRanges,
        allowedSpaces: poll.allowedSpaces,
        allSpacesAllowed: poll.allowedRanges.length === 0 && poll.allowedSpaces.length === 0,
        allowedRangesText: poll.allowedRanges
          .map(range => `${range.from}-${range.to}`)
          .join(", "),
        allowedSpacesText: poll.allowedSpaces.join(", "),
        options: poll.options?.map((option, index) => ({
          id: option.id,
          text: option.text,
          description: option.description ?? "",
          isNullifying: option.isNullifying,
          order: option.order || index,
        })) || [],
      });

      setOptions(poll.options?.map((option, index) => ({
        id: option.id,
        text: option.text,
        description: option.description ?? "",
        isNullifying: option.isNullifying,
        order: option.order || index,
      })) || []);
    }
  }, [poll, form]);

  const createPollMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/admin/polls", data);
      return response.json();
    },
    onSuccess: () => {
      console.log("✅ [POLL FORM] Create mutation success!");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
      toast({
        title: "Голосование создано",
        description: "Новое голосование успешно создано",
      });
      onComplete();
    },
    onError: (error: Error) => {
      console.error("❌ [POLL FORM] Create mutation error:", error);
      toast({
        title: "Ошибка при создании",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updatePollMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/admin/polls/${pollId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/polls"] });
      toast({
        title: "Голосование обновлено",
        description: "Изменения успешно сохранены",
      });
      onComplete();
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка при обновлении",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addOption = () => {
    console.log("📝 [POLL FORM] Adding new option");
    const newOption = {
      text: "",
      description: "",
      isNullifying: false,
      order: options.length,
    };
    console.log("📝 [POLL FORM] New option:", newOption);
    setOptions([...options, newOption]);
    console.log("📝 [POLL FORM] Updated options:", [...options, newOption]);
  };

  const removeOption = (index: number) => {
    const updatedOptions = options.filter((_, i) => i !== index)
      .map((option, i) => ({ ...option, order: i }));
    setOptions(updatedOptions);
  };

  const updateOption = (index: number, field: string, value: any) => {
    const updatedOptions = [...options];
    updatedOptions[index] = { ...updatedOptions[index], [field]: value };

    // If this is the nullifying option, unset all others
    if (field === 'isNullifying' && value) {
      updatedOptions.forEach((option, i) => {
        if (i !== index) {
          option.isNullifying = false;
        }
      });
    }

    setOptions(updatedOptions);
  };

  const handleDragEnd = (result: any) => {
    if (!result.destination) return;

    const reorderedOptions = Array.from(options);
    const [removed] = reorderedOptions.splice(result.source.index, 1);
    reorderedOptions.splice(result.destination.index, 0, removed);

    // Update order numbers
    const updatedOptions = reorderedOptions.map((option, index) => ({
      ...option,
      order: index,
    }));

    setOptions(updatedOptions);
  };

  const parseRanges = (text: string): Array<{from: number, to: number}> => {
    if (!text.trim()) return [];
    
    return text.split(',').map(range => {
      const [from, to] = range.trim().split('-').map(n => parseInt(n));
      return { from: from || 0, to: to || from || 0 };
    }).filter(range => range.from > 0 && range.to > 0);
  };

  const parseSpaces = (text: string): number[] => {
    if (!text.trim()) return [];
    
    return text.split(',')
      .map(n => parseInt(n.trim()))
      .filter(n => n > 0);
  };

  const onSubmit = (data: PollFormData) => {
    console.log("🚀 [POLL FORM] onSubmit called with data:", data);
    console.log("🚀 [POLL FORM] options state:", options);
    console.log("🚀 [POLL FORM] pollId:", pollId);
    console.log("🚀 [POLL FORM] form errors:", form.formState.errors);
    console.log("🚀 [POLL FORM] form isValid:", form.formState.isValid);
    
    // Используем варианты из состояния, а не из формы
    const validOptions = options.filter(option => option.text.trim() !== "");
    console.log("🚀 [POLL FORM] valid options:", validOptions);
    
    const pollData = {
      ...data,
      startAt: new Date(data.startAt),
      endAt: new Date(data.endAt),
      allowedRanges: data.allSpacesAllowed ? [] : parseRanges(data.allowedRangesText || ""),
      allowedSpaces: data.allSpacesAllowed ? [] : parseSpaces(data.allowedSpacesText || ""),
      options: validOptions, // Используем варианты из state
    };

    console.log("🚀 [POLL FORM] processed pollData:", pollData);

    delete (pollData as any).allowedRangesText;
    delete (pollData as any).allowedSpacesText;

    console.log("🚀 [POLL FORM] final pollData to send:", pollData);

    if (pollId) {
      console.log("🚀 [POLL FORM] calling updatePollMutation");
      updatePollMutation.mutate(pollData);
    } else {
      console.log("🚀 [POLL FORM] calling createPollMutation");
      createPollMutation.mutate(pollData);
    }
  };

  if (isLoading && pollId) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p>Загрузка данных голосования...</p>
        </CardContent>
      </Card>
    );
  }

  const nullifyingCount = options.filter(opt => opt.isNullifying).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Основная информация</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={form.formState.errors.title ? "text-destructive" : ""}>
                      Название голосования *
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Введите название" 
                        {...field} 
                        data-testid="input-poll-title"
                        className={form.formState.errors.title ? "border-destructive focus:ring-destructive" : ""}
                      />
                    </FormControl>
                    <FormMessage className="text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Описание</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Описание вопроса для голосования" 
                        rows={3}
                        {...field}
                        value={field.value ?? ""}
                        data-testid="textarea-poll-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="welcomeText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Приветственный текст</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Текст, который будет показан в модальном окне" 
                        rows={2}
                        {...field}
                        value={field.value ?? ""}
                        data-testid="textarea-welcome-text"
                      />
                    </FormControl>
                    <FormDescription>
                      Этот текст будет отображаться в приветственном окне
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Time Period */}
          <Card>
            <CardHeader>
              <CardTitle>Период голосования</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Дата и время начала *</FormLabel>
                      <FormControl>
                        <Input 
                          type="datetime-local" 
                          {...field} 
                          value={field.value}
                          data-testid="input-start-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Дата и время окончания *</FormLabel>
                      <FormControl>
                        <Input 
                          type="datetime-local" 
                          {...field} 
                          value={field.value}
                          data-testid="input-end-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Активно</FormLabel>
                      <FormDescription>
                        Включить голосование для участия
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch 
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Parking Spaces */}
          <Card>
            <CardHeader>
              <CardTitle>Разрешённые машиноместа *</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="allSpacesAllowed"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Все машиноместа</FormLabel>
                      <FormDescription>
                        Разрешить голосование владельцам всех машиномест
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch 
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-all-spaces-allowed"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {!form.watch("allSpacesAllowed") && (
                <>
                  <FormField
                    control={form.control}
                    name="allowedRangesText"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={form.formState.errors.allowedRangesText ? "text-destructive" : ""}>
                          Диапазоны машиномест
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="например: 30-57, 101-150" 
                            {...field} 
                            data-testid="input-allowed-ranges"
                            className={form.formState.errors.allowedRangesText ? "border-destructive focus:ring-destructive" : ""}
                          />
                        </FormControl>
                        <FormDescription>
                          Укажите диапазоны через запятую в формате: от-до
                        </FormDescription>
                        <FormMessage className="text-destructive" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="allowedSpacesText"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Отдельные машиноместа</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="например: 25, 58, 99" 
                            {...field} 
                            data-testid="input-allowed-spaces"
                          />
                        </FormControl>
                        <FormDescription>
                          Укажите номера через запятую, если нужны отдельные места
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="text-sm text-muted-foreground p-3 bg-muted/50 rounded-md">
                    <strong>Обязательно:</strong> Укажите хотя бы одно поле выше или включите "Все машиноместа"
                  </div>
                </>
              )}

              <FormField
                control={form.control}
                name="countingMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Режим подсчёта голосов</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-counting-mode">
                          <SelectValue placeholder="Выберите режим" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="per_space">По машиноместу</SelectItem>
                        <SelectItem value="per_owner">По владельцу</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      По машиноместу: один бюллетень на место. По владельцу: один бюллетень на человека.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Options */}
          <Card data-testid="options-section">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Варианты голосования
                <Button 
                  type="button" 
                  onClick={addOption}
                  size="sm"
                  data-testid="button-add-option"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить вариант
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {nullifyingCount > 1 && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-md p-4 mb-4">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      Может быть только один аннулирующий вариант
                    </span>
                  </div>
                </div>
              )}

              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="options">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                      {options.map((option, index) => (
                        <Draggable key={index} draggableId={index.toString()} index={index}>
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className="border border-border rounded-lg p-4 bg-card space-y-3"
                              data-testid={`option-${index}`}
                            >
                              <div className="flex items-center gap-3">
                                <div {...provided.dragHandleProps} className="cursor-grab">
                                  <GripVertical className="w-4 h-4 text-muted-foreground" />
                                </div>
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <Input
                                    placeholder="Текст варианта"
                                    value={option.text}
                                    onChange={(e) => updateOption(index, 'text', e.target.value)}
                                    data-testid={`input-option-text-${index}`}
                                  />
                                  <Input
                                    placeholder="Описание (опционально)"
                                    value={option.description}
                                    onChange={(e) => updateOption(index, 'description', e.target.value)}
                                    data-testid={`input-option-description-${index}`}
                                  />
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeOption(index)}
                                  className="text-destructive hover:text-destructive/80"
                                  data-testid={`button-remove-option-${index}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>

                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`nullifying-${index}`}
                                  checked={option.isNullifying}
                                  onChange={(e) => updateOption(index, 'isNullifying', e.target.checked)}
                                  className="rounded border-border"
                                  data-testid={`checkbox-nullifying-${index}`}
                                />
                                <label 
                                  htmlFor={`nullifying-${index}`}
                                  className="text-sm font-medium text-destructive cursor-pointer"
                                >
                                  Аннулирующий вариант
                                </label>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>

              {options.length === 0 && (
                <div className="text-center p-8 text-muted-foreground">
                  Добавьте варианты для голосования
                </div>
              )}
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onComplete}
              data-testid="button-cancel"
              className="min-h-[44px] touch-manipulation order-2 sm:order-1"
            >
              Отмена
            </Button>
            <Button 
              type="submit" 
              disabled={createPollMutation.isPending || updatePollMutation.isPending || options.filter(opt => opt.text.trim() !== "").length === 0}
              data-testid="button-save-poll"
              className="min-h-[44px] touch-manipulation order-1 sm:order-2"
              style={{ touchAction: 'manipulation' }}
              onClick={() => {
                console.log("🎯 [POLL FORM] Submit button clicked!");
                console.log("🎯 [POLL FORM] Button disabled?", createPollMutation.isPending || updatePollMutation.isPending || options.length === 0);
                console.log("🎯 [POLL FORM] Options length:", options.length);
                console.log("🎯 [POLL FORM] Create pending:", createPollMutation.isPending);
                console.log("🎯 [POLL FORM] Update pending:", updatePollMutation.isPending);
                console.log("🎯 [POLL FORM] Form state:", form.formState);
                console.log("🎯 [POLL FORM] Form errors:", form.formState.errors);
                console.log("🎯 [POLL FORM] Form values:", form.getValues());
                
                // Проверяем валидацию формы и количество вариантов
                const validOptions = options.filter(opt => opt.text.trim() !== "");
                console.log("🎯 [POLL FORM] Valid options count:", validOptions.length);
                
                form.trigger().then((isValid) => {
                  console.log("🎯 [POLL FORM] Form is valid?", isValid);
                  
                  // Проверяем варианты отдельно от формы
                  const hasValidOptions = validOptions.length > 0;
                  console.log("🎯 [POLL FORM] Has valid options?", hasValidOptions);
                  
                  if (!isValid || !hasValidOptions) {
                    let firstError = "";
                    let errorMessage = "";
                    
                    if (!hasValidOptions) {
                      firstError = "options";
                      errorMessage = "Добавьте хотя бы один вариант голосования";
                      // Прокручиваем к секции с вариантами
                      const optionsSection = document.querySelector('[data-testid="options-section"]') as HTMLElement;
                      if (optionsSection) {
                        optionsSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    } else {
                      firstError = Object.keys(form.formState.errors)[0];
                      console.log("🎯 [POLL FORM] First error field:", firstError);
                      
                      // Прокручиваем к первому полю с ошибкой
                      const errorElement = document.querySelector(`[name="${firstError}"]`) as HTMLElement;
                      if (errorElement) {
                        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        errorElement.focus();
                      }
                      
                      // Более конкретные сообщения об ошибках
                      const errorMessages = {
                        title: "Заполните название голосования",
                        description: "Заполните описание", 
                        welcomeText: "Заполните приветственный текст",
                        startAt: "Выберите дату и время начала",
                        endAt: "Выберите дату и время окончания",
                        allowedRangesText: "Укажите диапазоны парковочных мест",
                        allowedSpacesText: "Укажите номера парковочных мест",
                      };
                      
                      errorMessage = errorMessages[firstError as keyof typeof errorMessages] || `Проблема с полем: ${firstError}`;
                    }
                    
                    toast({
                      title: "Заполните обязательные поля",
                      description: errorMessage,
                      variant: "destructive",
                    });
                  }
                });
              }}
            >
              {createPollMutation.isPending || updatePollMutation.isPending ? 
                "Сохраняем..." : 
                (pollId ? "Обновить голосование" : "Создать голосование")
              }
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
