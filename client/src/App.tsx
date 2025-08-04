import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { authService } from "./lib/auth";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import EmployeeDashboard from "@/pages/dashboard/employee";
import HrDashboard from "@/pages/dashboard/hr";
import AdminDashboard from "@/pages/dashboard/admin";
import AuthGuard from "@/components/auth-guard";

function Router() {
  const isAuthenticated = authService.isAuthenticated();
  const user = authService.getUser();

  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      <Route path="/">
        {isAuthenticated ? (
          <Redirect to={`/dashboard/${user?.role}`} />
        ) : (
          <Redirect to="/login" />
        )}
      </Route>

      <Route path="/dashboard/employee">
        <AuthGuard requiredRole="employee">
          <EmployeeDashboard />
        </AuthGuard>
      </Route>

      <Route path="/dashboard/hr">
        <AuthGuard requiredRole="hr">
          <HrDashboard />
        </AuthGuard>
      </Route>

      <Route path="/dashboard/admin">
        <AuthGuard requiredRole="admin">
          <AdminDashboard />
        </AuthGuard>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
