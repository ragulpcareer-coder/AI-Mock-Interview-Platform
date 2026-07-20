import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-void flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>Something went wrong</h1>
          <p className="max-w-md mb-8" style={{ color: "var(--text-secondary)" }}>
            The application encountered an unexpected error. We've been notified and are working on a fix.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-accent rounded-lg font-medium hover:opacity-90 transition-colors"
            style={{ color: "var(--bg-void)" }}
          >
            Reload application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
