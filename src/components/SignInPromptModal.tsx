import { useEffect } from 'react';
import { LogIn, X } from 'lucide-react';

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
        className="aas-backdrop-enter absolute inset-0 bg-[#0d1714]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-sm rounded-2xl border border-[#dde3e1] bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-[#53615d] transition-colors hover:bg-[#f0f4f2] hover:text-[#14201c]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2
          id="signin-prompt-title"
          className="font-display pr-8 text-xl font-bold tracking-tight text-[#14201c]"
        >
          Sign in to report an animal
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#53615d]">
          Anyone can browse nearby reports. Please sign in with your Google account to submit a new report, or to edit or delete your own reports while their status is New.
        </p>

        {errorMessage && (
          <p className="mt-3 rounded-xl border border-[#e6c9c6] bg-[#fcf2f1] px-3 py-2 text-xs text-[#8f241c]">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0f5c4e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0c4a3f] disabled:cursor-wait disabled:opacity-80"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-[#53615d] transition-colors hover:bg-[#f2f5f4] hover:text-[#14201c]"
          >
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
