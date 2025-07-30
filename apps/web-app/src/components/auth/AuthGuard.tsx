import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuthStore } from '@/store/authStore';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
}

const AuthGuard: React.FC<AuthGuardProps> = ({ 
  children, 
  requiredPermissions = [] 
}) => {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  // Check if user has required permissions
  const hasRequiredPermissions = (userPermissions: string[], required: string[]): boolean => {
    if (required.length === 0) return true;
    return required.every(permission => userPermissions.includes(permission));
  };

  // Show loading spinner while checking authentication
  if (isAuthenticated === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return (
      <Navigate 
        to="/login" 
        state={{ from: location.pathname }} 
        replace 
      />
    );
  }

  // Check permissions if user is authenticated
  if (user && requiredPermissions.length > 0) {
    const userPermissions = user.permissions || [];
    
    if (!hasRequiredPermissions(userPermissions, requiredPermissions)) {
      return (
        <Navigate 
          to="/unauthorized" 
          state={{ requiredPermissions }} 
          replace 
        />
      );
    }
  }

  return <>{children}</>;
};

export default AuthGuard;