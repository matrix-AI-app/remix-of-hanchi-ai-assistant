import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { analytics } from "@/utils/analytics";
import { RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
    analytics.trackError(error.message, {
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });
    if (/dynamically imported module|loading chunk|importing a module script/i.test(error.message) && !sessionStorage.getItem("matrix_chunk_reload")) {
      sessionStorage.setItem("matrix_chunk_reload", "1");
      window.location.reload();
    }
  }

  private handleReset = () => {
    sessionStorage.removeItem("matrix_chunk_reload");
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="max-w-md w-full text-center space-y-4">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold">M</div>
            <h1 className="text-2xl font-bold text-foreground">Matrix AI needs a refresh</h1>
            <p className="text-muted-foreground">
              The page couldn’t load. Reload to get the latest version.
            </p>
            {this.state.error && (
              <details className="text-left text-xs bg-muted p-4 rounded-lg">
                <summary className="cursor-pointer font-semibold">Error Details</summary>
                <pre className="mt-2 overflow-auto">
                  {this.state.error.message}
                </pre>
              </details>
            )}
            <Button onClick={this.handleReset} className="mt-4">
              <RefreshCw size={16} className="mr-2" /> Reload &amp; Update
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
