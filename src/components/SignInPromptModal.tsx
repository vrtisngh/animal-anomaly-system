import { useEffect } from 'react';
import { LogIn, X } from 'lucide-react';
import { AnimalIcon } from './AnimalIcon';

interface SignInPromptModalProps {
  isOpen: boolean;
  isSigningIn: boolean;
  errorMessage: string | null;
  onSignIn: () => void;
  onClose: () => void;
}

export function SignInPromptModal({
  isOpen,
  isSigningIn,
  errorMessage,
  onSignIn,
  onClose,
}: SignInPromptModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-prompt-title"
    >
      <div
        className="aas-backdrop-enter absolute inset-0 bg-[#15241d]/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="aas-modal-enter relative w-full max-w-sm rounded-3xl border border-[#e6dac4] bg-[#fffdf8] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute top-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-full text-[#5a6158] transition-colors hover:bg-[#f2eadc] hover:text-[#1c4a38]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-3 flex items-center gap-2">
          <AnimalIcon animalType="Dog" size="md" />
          <AnimalIcon animalType="Cat" size="md" />
          <AnimalIcon animalType="Bird" size="md" />
        </div>

        <h2
          id="signin-prompt-title"
          className="font-display pr-6 text-2xl font-semibold tracking-tight text-[#1f241f]"
        >
          Sign in to help
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5a6158]">
          Anyone can explore nearby wildlife reports. Sign in with your Google account to submit a report, track your submissions, or rate rescue handling.
        </p>

        {errorMessage && (
          <p className="mt-3 rounded-2xl border border-[#ecc4bc] bg-[#fbe9e4] px-3.5 py-2.5 text-xs font-semibold text-[#9a2e22]">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1c4a38] px-5 py-2.5 text-sm font-bold text-[#faf5ec] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#15392b] active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl px-4 py-2 text-sm font-semibold text-[#5a6158] transition-colors hover:bg-[#f2eadc] hover:text-[#1f241f]"
          >
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
