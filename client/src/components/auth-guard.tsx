import { ReactNode } from 'react';
import { Redirect } from 'wouter';
import { authService } from '@/lib/auth';

interface AuthGuardProps {
  children: ReactNode;
  requiredRole?: string;
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const isAuthenticated = authService.isAuthenticated();
  const user = authService.getUser();

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Redirect to={`/dashboard/${user?.role}`} />;
  }

  return <>{children}</>;
}
