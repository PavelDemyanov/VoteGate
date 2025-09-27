/**
 * Validates Russian phone numbers
 * Accepts formats: +7XXXXXXXXXX, 8XXXXXXXXXX, 7XXXXXXXXXX
 * Where X can be any digits
 */
export function validatePhoneNumber(phone: string): boolean {
  if (!phone) return false;
  
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');
  
  // Check for valid Russian phone patterns with any digits
  const patterns = [
    /^\+7\d{10}$/,  // +7XXXXXXXXXX
    /^8\d{10}$/,    // 8XXXXXXXXXX  
    /^7\d{10}$/,    // 7XXXXXXXXXX
  ];
  
  return patterns.some(pattern => pattern.test(cleaned));
}

/**
 * Formats phone number with Russian mask: +7 (XXX) XXX-XX-XX
 */
export function formatPhoneNumber(input: string): string {
  if (!input) return '';
  
  // Remove all non-digit characters
  let cleaned = input.replace(/\D/g, '');
  
  // Handle different starting formats
  if (cleaned.startsWith('8')) {
    cleaned = '7' + cleaned.slice(1);
  } else if (cleaned.startsWith('7')) {
    // Keep as is
  } else if (cleaned.length > 0) {
    // For any other digits, prepend with 7
    cleaned = '7' + cleaned;
  }
  
  // Ensure it starts with 7
  if (!cleaned.startsWith('7')) {
    cleaned = '7' + cleaned;
  }
  
  // Limit to 11 digits (7 + 10 digits)
  cleaned = cleaned.slice(0, 11);
  
  // Format as +7 (XXX) XXX-XX-XX
  if (cleaned.length >= 1) {
    let formatted = '+7';
    
    if (cleaned.length > 1) {
      const remaining = cleaned.slice(1);
      
      if (remaining.length > 0) {
        formatted += ' (';
        formatted += remaining.slice(0, 3);
        
        if (remaining.length > 3) {
          formatted += ') ';
          formatted += remaining.slice(3, 6);
          
          if (remaining.length > 6) {
            formatted += '-';
            formatted += remaining.slice(6, 8);
            
            if (remaining.length > 8) {
              formatted += '-';
              formatted += remaining.slice(8, 10);
            }
          }
        } else if (remaining.length === 3) {
          formatted += ')';
        }
      }
    }
    
    return formatted;
  }
  
  return input;
}

/**
 * Removes formatting from phone number and returns clean digits
 */
export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Converts phone number to standard format for storage (+7XXXXXXXXXX)
 */
export function normalizePhoneNumber(phone: string): string {
  const cleaned = cleanPhoneNumber(phone);
  
  if (cleaned.startsWith('8') && cleaned.length === 11) {
    return '+7' + cleaned.slice(1);
  }
  
  if (cleaned.startsWith('7') && cleaned.length === 11) {
    return '+' + cleaned;
  }
  
  if (cleaned.length === 10) {
    return '+7' + cleaned;
  }
  
  return phone; // Return original if can't normalize
}

/**
 * Gets placeholder text for phone input
 */
export function getPhonePlaceholder(): string {
  return '+7 (___) ___-__-__';
}

/**
 * Validates that phone number follows Russian format
 * More strict validation for final submission
 */
export function isValidRussianPhone(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  
  // Must be exactly +7 followed by 10 digits
  const pattern = /^\+7\d{10}$/;
  return pattern.test(normalized);
}

/**
 * Gets user-friendly error message for invalid phone
 */
export function getPhoneValidationError(phone: string): string {
  if (!phone) {
    return 'Номер телефона обязателен';
  }
  
  const cleaned = cleanPhoneNumber(phone);
  
  if (cleaned.length < 10) {
    return 'Номер телефона слишком короткий';
  }
  
  if (cleaned.length > 11) {
    return 'Номер телефона слишком длинный';
  }
  
  if (!isValidRussianPhone(phone)) {
    return 'Введите корректный российский номер телефона';
  }
  
  return '';
}

/**
 * Input handler for phone number fields with auto-formatting
 */
export function handlePhoneInput(
  value: string,
  onChange: (value: string) => void
): void {
  const formatted = formatPhoneNumber(value);
  onChange(formatted);
}
