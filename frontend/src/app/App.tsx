import { useEffect, useState } from "react";
import { ApolloProvider } from "@apollo/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { apolloClient } from "@/lib/apollo";
import { LoginPage } from "@/features/auth/components/LoginPage";
import { SignupPage } from "@/features/auth/components/SignupPage";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { DashboardLayout } from "./DashboardLayout";
import { SetupBillingPage } from "@/features/billing/components/SetupBillingPage";
import { BillingPage } from "@/features/billing/components/BillingPage";
import { SubscriptionGate } from "@/features/billing/components/SubscriptionGate";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useBillingStore } from "@/features/billing/store/useBillingStore";
import { ME } from "@/graphql/operations/auth";

function AuthCheck({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const setAuth = useAuthStore((s) => s.setAuth);
  const fetchSubscription = useBillingStore((s) => s.fetchSubscription);
  const [checking, setChecking] = useState(!!token);

  useEffect(() => {
    if (!token) return;

    apolloClient
      .query({ query: ME, fetchPolicy: "network-only" })
      .then(({ data }) => {
        if (data.me) {
          setAuth(token, data.me);
          return fetchSubscription();
        } else {
          logout();
        }
      })
      .catch(() => {
        logout();
      })
      .finally(() => {
        setChecking(false);
      });
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <AuthCheck>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/setup-billing"
              element={
                <ProtectedRoute>
                  <SetupBillingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/billing"
              element={
                <ProtectedRoute>
                  <BillingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <SubscriptionGate>
                    <DashboardLayout />
                  </SubscriptionGate>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthCheck>
      </BrowserRouter>
    </ApolloProvider>
  );
}

export default App;
