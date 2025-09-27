import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { registrationDataSchema, RegistrationData, VotingData, Poll } from "@shared/schema";
import { formatPhoneNumber, validatePhoneNumber } from "@/lib/phone-validation";
import { Plus, Trash2, Info, ArrowLeft, Home } from "lucide-react";

interface RegistrationFormProps {
  pollId: string;
  onComplete: (data: VotingData) => void;
  onBack: () => void;
}

export function RegistrationForm({ pollId, onComplete, onBack }: RegistrationFormProps) {
  const [parkingSpaces, setParkingSpaces] = useState<number[]>([]);
  const [newSpace, setNewSpace] = useState("");
  
  // Get available parking spaces for the selected poll
  const { data: availableSpacesData } = useQuery<{ availableSpaces: number[] }>({
    queryKey: ["/api/polls", pollId, "available-spaces"],
    enabled: !!pollId,
  });
  
  const availableSpaces = availableSpacesData?.availableSpaces || [];

  // Create storage key based on pollId
  const storageKey = `registrationForm_${pollId}`;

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

  // Restore form data from localStorage on component mount or reset when pollId changes
  useEffect(() => {
    try {
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        // Restore form values
        form.reset(parsedData);
        // Restore parking spaces state
        if (parsedData.parkingSpaces) {
          setParkingSpaces(parsedData.parkingSpaces);
        }
      } else {
        // No saved data for this poll - reset form and parking spaces
        form.reset({
          lastName: "",
          firstName: "",
          middleName: "",
          phone: "",
          parkingSpaces: [],
        });
        setParkingSpaces([]);
      }
    } catch (error) {
      console.warn('Failed to restore form data from localStorage:', error);
      // Reset on error as well
      form.reset({
        lastName: "",
        firstName: "",
        middleName: "",
        phone: "",
        parkingSpaces: [],
      });
      setParkingSpaces([]);
    }
  }, [pollId, storageKey, form]);

  // Save form data to localStorage whenever form values change
  useEffect(() => {
    const subscription = form.watch((value) => {
      try {
        // Include parking spaces in the saved data
        const dataToSave = {
          ...value,
          parkingSpaces: parkingSpaces
        };
        localStorage.setItem(storageKey, JSON.stringify(dataToSave));
      } catch (error) {
        console.warn('Failed to save form data to localStorage:', error);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, parkingSpaces, storageKey]);

  const addParkingSpace = () => {
    const spaceNumber = parseInt(newSpace);
    if (spaceNumber && spaceNumber > 0 && !parkingSpaces.includes(spaceNumber)) {
      const updatedSpaces = [...parkingSpaces, spaceNumber];
      setParkingSpaces(updatedSpaces);
      form.setValue("parkingSpaces", updatedSpaces);
      setNewSpace("");
    }
  };
  
  const addParkingSpaceFromSelect = (spaceValue: string) => {
    const spaceNumber = parseInt(spaceValue);
    if (spaceNumber && !parkingSpaces.includes(spaceNumber)) {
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

  const handlePhoneChange = (value: string, prevValue: string = "") => {
    // If the new value is shorter than the previous, user is deleting
    if (value.length < prevValue.length) {
      // Remove all non-digit characters to get clean number
      const cleanValue = value.replace(/\D/g, '');
      const prevCleanValue = prevValue.replace(/\D/g, '');
      
      // If we have very few digits, clear the field completely
      if (cleanValue.length <= 1) {
        return '';
      }
      
      // Special case: if we're deleting from area code (like going from "7912" to "791")
      // and the previous value was formatted, allow progressive clearing
      if (cleanValue.length <= 3) {
        return cleanValue.length === 1 ? '' : `+7`;
      }
      
      // If user deleted a digit but we still have 4+ digits, apply formatting normally
      // But check if this is a delete operation that should continue clearing
      if (cleanValue.length >= 4) {
        // If the user is deleting and we have exactly 4 digits (7 + 3 area code)
        // and the previous had more digits, allow normal formatting
        // But if previous also had 4 digits, they're trying to delete area code
        if (cleanValue.length === 4 && prevCleanValue.length === 4) {
          // User is trying to delete from area code, reduce to just country code
          return '+7';
        }
        
        const formatted = formatPhoneNumber(cleanValue);
        return formatted;
      }
    }
    
    // Normal input - format as usual
    const formatted = formatPhoneNumber(value);
    return formatted;
  };

  const setPhoneCursorPosition = (input: HTMLInputElement, value: string) => {
    // Set cursor position in the logical place for user input
    setTimeout(() => {
      if (!value || value === '+7' || value === '+7 ') {
        // Empty field or just country code - position after "+7 " where user starts typing
        input.setSelectionRange(3, 3);
      } else if (value.startsWith('+7 (') && value.includes(')')) {
        // Has area code, position based on content
        const digits = value.replace(/\D/g, '');
        if (digits.length <= 4) {
          // Still entering area code
          const areaCodeLength = digits.length - 1; // subtract country code
          const pos = 4 + areaCodeLength; // after "+7 (" + area code digits
          input.setSelectionRange(pos, pos);
        } else {
          // Area code complete, position at end
          input.setSelectionRange(value.length, value.length);
        }
      } else {
        // Default to end of field
        input.setSelectionRange(value.length, value.length);
      }
    }, 0);
  };

  const handlePhoneFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const input = e.target;
    const value = input.value;
    
    if (!value) {
      // Empty field - set base format and position cursor
      const newValue = '+7 ';
      form.setValue("phone", newValue);
      // Position cursor at the end where user should start typing
      setTimeout(() => {
        input.setSelectionRange(3, 3); // After "+7 "
      }, 0);
    } else {
      setPhoneCursorPosition(input, value);
    }
  };

  const handlePhoneClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.target as HTMLInputElement;
    const value = input.value;
    setPhoneCursorPosition(input, value);
  };

  const onSubmit = (data: RegistrationData) => {
    // Convert registration data to voting data by adding empty selectedOptions and default isPublic
    const votingData: VotingData = {
      ...data,
      selectedOptions: [],
      isPublic: true, // По умолчанию результаты публичны
    };
    
    // Clear saved form data on successful submission
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Failed to clear form data from localStorage:', error);
    }
    
    onComplete(votingData);
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-2 sm:px-4 overflow-x-hidden">
      <Card className="w-full">
        <CardContent className="p-3 sm:p-8 w-full">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">Регистрация для голосования</h2>
            <p className="text-muted-foreground">Заполните данные для участия в голосовании</p>
          </div>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 w-full">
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
                        <FormLabel className="flex items-center gap-1">Отчество</FormLabel>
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
                          placeholder="+7 (___) ___-__-__"
                          {...field}
                          onChange={(e) => {
                            const formatted = handlePhoneChange(e.target.value, field.value || "");
                            field.onChange(formatted);
                            // Set cursor position after change
                            setTimeout(() => setPhoneCursorPosition(e.target, formatted), 0);
                          }}
                          onFocus={handlePhoneFocus}
                          onClick={handlePhoneClick}
                          data-testid="input-phone"
                        />
                      </FormControl>
                      <p className="text-sm text-muted-foreground">Российские номера телефонов</p>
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
                        Выберите машиноместо
                      </label>
                      <Select 
                        value={newSpace} 
                        onValueChange={(value) => {
                          setNewSpace(value);
                          addParkingSpaceFromSelect(value);
                        }}
                      >
                        <SelectTrigger className="max-w-xs mt-1" data-testid="select-parking-space">
                          <SelectValue placeholder="Выберите доступное место" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableSpaces
                            .filter(space => !parkingSpaces.includes(space))
                            .map((space) => (
                              <SelectItem key={space} value={space.toString()}>
                                Место №{space}
                              </SelectItem>
                            ))}
                          {availableSpaces.filter(space => !parkingSpaces.includes(space)).length === 0 && (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              Нет доступных мест
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                
                <div className="bg-accent/50 p-4 rounded-md border border-accent">
                  <p className="text-sm text-accent-foreground flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                    В списке показаны только доступные для голосования машиноместа. 
                    Места, за которые уже проголосовали, исключены из списка.
                  </p>
                </div>
              </div>

              {/* Form Actions */}
              <div className="pt-6 border-t border-border space-y-4">
                {/* Мобильная версия: кнопки вертикально */}
                <div className="sm:hidden space-y-3">
                  <div className="text-sm text-muted-foreground text-center">
                    <span className="text-destructive">*</span> — обязательные поля
                  </div>
                  <div className="space-y-2">
                    <Button 
                      type="submit" 
                      className="w-full justify-center gap-2"
                      disabled={parkingSpaces.length === 0}
                      data-testid="button-continue"
                    >
                      Продолжить
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Button>
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={onBack}
                      className="w-full justify-center gap-2"
                      data-testid="button-back-home"
                    >
                      <Home className="w-4 h-4" />
                      На главную
                    </Button>
                  </div>
                </div>

                {/* Десктопная версия: кнопки горизонтально */}
                <div className="hidden sm:flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={onBack}
                      className="flex items-center gap-2"
                      data-testid="button-back-home"
                    >
                      <Home className="w-4 h-4" />
                      На главную
                    </Button>
                    <div className="text-sm text-muted-foreground">
                      <span className="text-destructive">*</span> — обязательные поля
                    </div>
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
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
