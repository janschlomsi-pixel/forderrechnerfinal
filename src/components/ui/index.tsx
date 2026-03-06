/**
 * Wiederverwendbare UI-Komponenten
 */

import { useState } from 'react';
import { cn } from '../../utils/cn';

// ============================================
// Icons
// ============================================

export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

export function AlertTriangleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

export function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function EuroIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 15.536c-1.171 1.952-3.07 1.952-4.242 0-1.172-1.953-1.172-5.119 0-7.072 1.171-1.952 3.07-1.952 4.242 0M8 10.5h4m-4 3h4" />
    </svg>
  );
}

// ============================================
// Card
// ============================================

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-[#e5e7eb] shadow-sm',
        className
      )}
    >
      {children}
    </div>
  );
}

// ============================================
// Form Components
// ============================================

export function InputLabel({
  children,
  htmlFor,
  required,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-gray-700 mb-1"
    >
      {children}
      {required && <span className="text-red-500 ml-1">*</span>}
    </label>
  );
}

export function Input({
  type = 'text',
  value,
  onChange,
  className,
  suffix,
  onFocus,
  onBlur,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { suffix?: string }) {
  // For number inputs: use internal string state so user can fully clear the field
  const [internalValue, setInternalValue] = useState<string>(
    type === 'number' ? String(value ?? '') : ''
  );
  const [isFocused, setIsFocused] = useState(false);

  // Sync internal state when external value changes and field is not focused
  const displayValue = type === 'number'
    ? (isFocused ? internalValue : (value === 0 || value === '' || value === undefined ? '' : String(value)))
    : value;

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (type === 'number') {
      const strVal = value === 0 || value === '' || value === undefined ? '' : String(value);
      setInternalValue(strVal);
      // Select all on focus so user can easily overwrite
      setTimeout(() => e.target.select(), 0);
    }
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (type === 'number' && internalValue === '') {
      // If empty on blur, update parent with 0
      const syntheticEvent = {
        ...e,
        target: { ...e.target, value: '0' },
      } as React.ChangeEvent<HTMLInputElement>;
      onChange?.(syntheticEvent);
    }
    onBlur?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (type === 'number') {
      const raw = e.target.value;
      // Allow empty, digits, minus, decimal point
      if (raw === '' || raw === '-' || /^-?\d*\.?\d*$/.test(raw)) {
        setInternalValue(raw);
        if (raw !== '' && raw !== '-' && raw !== '.') {
          onChange?.(e);
        }
      }
      return;
    }
    onChange?.(e);
  };

  return (
    <div className="relative">
      <input
        type={type === 'number' ? 'text' : type}
        inputMode={type === 'number' ? 'numeric' : undefined}
        value={displayValue ?? ''}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cn(
          'w-full px-3 py-2.5 border border-[#e5e7eb] rounded-lg text-sm',
          'focus:ring-2 focus:ring-[#059669] focus:border-[#059669] outline-none transition-all',
          suffix && 'pr-12',
          className
        )}
        {...props}
      />
      {suffix && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
          {suffix}
        </span>
      )}
    </div>
  );
}

export function Select({
  value,
  onChange,
  options,
  className,
  placeholder,
}: {
  value: string | number;
  onChange: (value: string) => void;
  options: { value: string | number; label: string }[];
  className?: string;
  placeholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find(o => String(o.value) === String(value));

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'w-full px-3 py-2.5 pr-10 border border-[#e5e7eb] rounded-lg text-sm text-left',
          'bg-white transition-all cursor-pointer',
          'hover:border-gray-300',
          isOpen && 'ring-2 ring-[#059669] border-[#059669]',
          className
        )}
      >
        <span className={selectedOption ? 'text-gray-900' : 'text-gray-400'}>
          {selectedOption?.label || placeholder || 'Auswählen...'}
        </span>
        <ChevronDownIcon
          className={cn(
            'absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <>
          {/* Backdrop to close dropdown */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          {/* Dropdown menu */}
          <div className="absolute z-50 mt-1 w-full bg-white border border-[#e5e7eb] rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(String(opt.value));
                  setIsOpen(false);
                }}
                className={cn(
                  'w-full px-3 py-2.5 text-left text-sm transition-colors',
                  'hover:bg-[#059669]/10 hover:text-[#059669]',
                  String(opt.value) === String(value)
                    ? 'bg-[#059669]/5 text-[#059669] font-medium'
                    : 'text-gray-700'
                )}
              >
                <div className="flex items-center justify-between">
                  <span>{opt.label}</span>
                  {String(opt.value) === String(value) && (
                    <CheckIcon className="w-4 h-4 text-[#059669]" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}


export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <label className={cn('inline-flex items-center', disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer')}>
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => !disabled && onChange(e.target.checked)}
          disabled={disabled}
        />
        <div
          className={cn(
            'w-11 h-6 rounded-full transition-colors',
            checked ? 'bg-[#059669]' : 'bg-gray-300'
          )}
        />
        <div
          className={cn(
            'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
            checked && 'translate-x-5'
          )}
        />
      </div>
      {label && <span className="ml-3 text-sm text-gray-700">{label}</span>}
    </label>
  );
}

export function RadioGroup({
  value,
  onChange,
  options,
  name,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; description?: string }[];
  name: string;
}) {
  return (
    <div className="space-y-2">
      {options.map((opt) => (
        <label
          key={opt.value}
          className={cn(
            'flex items-start p-3 border rounded-lg cursor-pointer transition-all',
            value === opt.value
              ? 'border-[#059669] bg-[#059669]/5'
              : 'border-[#e5e7eb] hover:border-gray-300'
          )}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="mt-0.5 w-4 h-4 text-[#059669] border-gray-300 focus:ring-[#059669]"
          />
          <div className="ml-3">
            <span className="text-sm font-medium text-gray-900">{opt.label}</span>
            {opt.description && (
              <p className="text-xs text-gray-500 mt-0.5">{opt.description}</p>
            )}
          </div>
        </label>
      ))}
    </div>
  );
}

// ============================================
// Buttons
// ============================================

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <button
      className={cn(
        'font-medium rounded-lg transition-all flex items-center justify-center gap-2',
        // Variants
        variant === 'primary' && 'bg-[#059669] text-white hover:bg-[#047857] disabled:bg-gray-300',
        variant === 'secondary' && 'bg-[#2563eb] text-white hover:bg-[#1d4ed8] disabled:bg-gray-300',
        variant === 'outline' && 'border-2 border-[#059669] text-[#059669] hover:bg-[#059669]/10',
        variant === 'ghost' && 'text-gray-600 hover:bg-gray-100',
        // Sizes
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-6 py-3 text-base',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}

// ============================================
// Progress Steps
// ============================================

export function ProgressSteps({
  steps,
  currentStep,
  onStepClick,
}: {
  steps: { id: string; label: string }[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}) {
  return (
    <div className="flex items-center justify-between w-full">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center flex-1 last:flex-none">
          <button
            onClick={() => onStepClick?.(index)}
            disabled={!onStepClick || index > currentStep}
            className={cn(
              'flex items-center gap-2 transition-all',
              index <= currentStep ? 'text-[#059669]' : 'text-gray-400',
              onStepClick && index <= currentStep && 'cursor-pointer hover:opacity-80'
            )}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all',
                index < currentStep && 'bg-[#059669] text-white',
                index === currentStep && 'bg-[#059669] text-white ring-4 ring-[#059669]/20',
                index > currentStep && 'bg-gray-200 text-gray-500'
              )}
            >
              {index < currentStep ? <CheckIcon className="w-4 h-4" /> : index + 1}
            </div>
            <span className="hidden sm:block text-sm font-medium">{step.label}</span>
          </button>
          {index < steps.length - 1 && (
            <div
              className={cn(
                'flex-1 h-0.5 mx-2 sm:mx-4',
                index < currentStep ? 'bg-[#059669]' : 'bg-gray-200'
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================
// Accordion
// ============================================

export function Accordion({
  title,
  defaultOpen = false,
  children,
  badge,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-[#e5e7eb] rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900">{title}</span>
          {badge}
        </div>
        <ChevronDownIcon
          className={cn(
            'w-5 h-5 text-gray-500 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>
      {isOpen && <div className="p-4 border-t border-[#e5e7eb]">{children}</div>}
    </div>
  );
}

// ============================================
// Alerts
// ============================================

export function Alert({
  type,
  title,
  children,
  onClose,
}: {
  type: 'success' | 'warning' | 'error' | 'info';
  title?: string;
  children: React.ReactNode;
  onClose?: () => void;
}) {
  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };

  const icons = {
    success: <CheckIcon className="w-5 h-5 text-green-600" />,
    warning: <AlertTriangleIcon className="w-5 h-5 text-amber-600" />,
    error: <XIcon className="w-5 h-5 text-red-600" />,
    info: <InfoIcon className="w-5 h-5 text-blue-600" />,
  };

  return (
    <div className={cn('p-4 border rounded-lg', styles[type])}>
      <div className="flex gap-3">
        {icons[type]}
        <div className="flex-1">
          {title && <h4 className="font-semibold mb-1">{title}</h4>}
          <div className="text-sm">{children}</div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:opacity-70">
            <XIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================
// Badge
// ============================================

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md';
  className?: string;
}) {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full',
        variants[variant],
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-sm',
        className
      )}
    >
      {children}
    </span>
  );
}

// ============================================
// Tooltip
// ============================================

export function Tooltip({
  children,
  content,
}: {
  children: React.ReactNode;
  content: string;
}) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap">
          {content}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
}

// ============================================
// Formatters
// ============================================

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}
