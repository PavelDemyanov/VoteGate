import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { registrationDataSchema, RegistrationData, VotingData } from "@shared/schema";
import { formatPhoneNumber, validatePhoneNumber } from "@/lib/phone-validation";
import { Plus, Trash2, Info } from "lucide-react";

interface RegistrationFormProps {
  onComplete: (data: VotingData) => void;
}

export function RegistrationForm({ onComplete }: RegistrationFormProps) {
  const [parkingSpaces, setParkingSpaces] = useState<number[]>([]);
  const [newSpace, setNewSpace] = useState("");

  const form = useForm<RegistrationData>({
    resolver: zodResolver(registrationDataSchema),
    defaultValues: {
      lastName: "",
      firstName: "",
      middleName: "",
      phone: "",
      parkingSpaces: [],
    },
  });

  const addParkingSpace = () => {
    const spaceNumber = parseInt(newSpace);
    if (spaceNumber && spaceNumber > 0 && !parkingSpaces.includes(spaceNumber)) {
      const updatedSpaces = [...parkingSpaces, spaceNumber];
      setParkingSpaces(updatedSpaces);
      form.setValue("parkingSpaces", updatedSpaces);
      setNewSpace("");
    }
  };

  const removeParkingSpace = (index: number) => {
    const updatedSpaces = parkingSpaces.filter((_, i) => i !== index);
    setParkingSpaces(updatedSpaces);
    form.setValue("parkingSpaces", updatedSpaces);
  };

  const handlePhoneChange = (value: string) => {
    const formatted = formatPhoneNumber(value);
    form.setValue("phone", formatted);
    return formatted;
  };

  const onSubmit = (data: RegistrationData) => {
    // Convert registration data to voting data by adding empty selectedOptions
    const votingData: VotingData = {
      ...data,
      selectedOptions: [],
    };
    onComplete(votingData);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Card>
        <CardContent className="p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">Регистрация для голосования</h2>
            <p className="text-muted-foreground">Заполните данные для участия в голосовании</p>
          </div>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                  Персональные данные
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Фамилия
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Введите фамилию" 
                            {...field} 
                            data-testid="input-last-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-1">
                          Имя
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Введите имя" 
                            {...field} 
                            data-testid="input-first-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="middleName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Отчество</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Введите отчество" 
                            {...field} 
                            data-testid="input-middle-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                  Контактная информация
                </h3>
                
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1">
                        Мобильный телефон
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input 
                          className="max-w-xs font-mono"
                          placeholder="+7 (9__) ___-__-__"
                          {...field}
                          onChange={(e) => {
                            const formatted = handlePhoneChange(e.target.value);
                            field.onChange(formatted);
                          }}
                          data-testid="input-phone"
                        />
                      </FormControl>
                      <p className="text-sm text-muted-foreground">Только российские мобильные номера</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Parking Spaces */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
                  Машиноместа
                </h3>
                
                <div className="space-y-3">
                  {parkingSpaces.map((space, index) => (
                    <div key={index} className="flex items-center gap-3 p-4 bg-muted/30 rounded-md border border-border">
                      <div className="flex-1">
                        <label className="text-sm font-medium text-foreground">
                          Номер машиноместа
                        </label>
                        <div className="text-lg font-semibold text-foreground mt-1">{space}</div>
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost"
                        size="sm"
                        onClick={() => removeParkingSpace(index)}
                        className="text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                        data-testid={`button-remove-space-${index}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  
                  <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-md border border-border">
                    <div className="flex-1">
                      <label className="text-sm font-medium text-foreground">
                        Номер машиноместа
                      </label>
                      <Input 
                        type="number" 
                        className="max-w-xs mt-1"
                        placeholder="например: 42"
                        min="1"
                        value={newSpace}
                        onChange={(e) => setNewSpace(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addParkingSpace();
                          }
                        }}
                        data-testid="input-new-parking-space"
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={addParkingSpace}
                      data-testid="button-add-parking-space"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <Button 
                  type="button" 
                  variant="ghost"
                  className="flex items-center gap-2 text-primary hover:text-primary/80 p-0"
                  onClick={addParkingSpace}
                  data-testid="button-add-more-spaces"
                >
                  <Plus className="w-4 h-4" />
                  Добавить ещё машиноместо
                </Button>
                
                <div className="bg-accent/50 p-4 rounded-md border border-accent">
                  <p className="text-sm text-accent-foreground flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                    Для данного голосования могут быть ограничения по номерам машиномест. 
                    Проверьте разрешённые диапазоны в информации о голосовании.
                  </p>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-between items-center pt-6 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  <span className="text-destructive">*</span> — обязательные поля
                </div>
                <Button 
                  type="submit" 
                  className="flex items-center gap-2"
                  disabled={parkingSpaces.length === 0}
                  data-testid="button-continue"
                >
                  Продолжить
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
