import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.operationType) {
        readable = `Sync ${parsed.operationType} failed: ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030503] text-[#e6f2e8] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#23402c] bg-[#080e0a] rounded-xl p-6 space-y-4">
            <h1 className="font-display text-xl font-semibold text-[#e6f2e8]">
              Something interrupted Cyber-deck
            </h1>
            <p className="text-sm text-[#8ea894] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00ff66] text-[#030503] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
