import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, UserRole } from '@/types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for demo
const mockUsers: Record<UserRole, User> = {
  student: {
    id: 'STU001',
    name: 'Rahul Sharma',
    email: 'rahul@college.edu',
    role: 'student',
    department: 'Computer Science',
    rollNumber: 'CS2024001',
  },
  teacher: {
    id: 'TCH001',
    name: 'Dr. Priya Patel',
    email: 'priya@college.edu',
    role: 'teacher',
    department: 'Computer Science',
    employeeId: 'EMP001',
  },
  admin: {
    id: 'ADM001',
    name: 'Admin User',
    email: 'admin@college.edu',
    role: 'admin',
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = async (email: string, password: string, role: UserRole): Promise<boolean> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // For demo, accept any credentials
    if (email && password) {
      setUser(mockUsers[role]);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
