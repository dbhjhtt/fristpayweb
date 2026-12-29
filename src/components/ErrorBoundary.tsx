import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading First Pay. Please try refreshing.';
      if (this.state.message.includes('PERMISSION_DENIED') || this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Access was denied for this action. Make sure you are signed in with a verified account.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'The daily database usage quota has been reached. Please try again after midnight Pacific.';
      }

      return (
        <div className="min-h-screen bg-[#F4FAF6] flex items-center justify-center p-6">
          <div className="fp-surface-card w-full max-w-md p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#0E2419]">Unable to load screen</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{friendly}</p>
            <button
              onClick={this.handleReset}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
