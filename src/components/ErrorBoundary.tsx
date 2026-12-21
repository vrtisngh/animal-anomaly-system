import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#faf5ec] p-6">
          <div className="aas-card-shadow w-full max-w-md rounded-3xl border border-[#e6dac4] bg-[#fffdf8] p-7 text-center">
            <div className="mx-auto mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#fbe9e4] text-[#b53728]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-semibold text-[#1f241f]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5a6158]">
              The app ran into an unexpected issue loading reports. Reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1c4a38] px-5 py-2.5 text-sm font-bold text-[#faf5ec] transition-colors hover:bg-[#15392b]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload app</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
