import { create } from 'zustand';
import { User } from '../types';
import { setCookie, getCookie, deleteCookie } from '../utils/cookie';

function decodeToken(token: string): User | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return {
      id: parseInt(payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? '0'),
      name: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ?? '',
      email: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ?? '',
      role: payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? 'user',
      createdAt: '',
    };
  } catch {
    return null;
  }
}

const savedToken = getCookie('token');
const savedUser = savedToken ? decodeToken(savedToken) : null;

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: savedUser,
  token: savedToken,
  isAuthenticated: !!savedToken && !!savedUser,
  setAuth: (user, token) => {
    setCookie('token', token, 7);
    set({ user, token, isAuthenticated: true });
  },
  logout: () => {
    deleteCookie('token');
    set({ user: null, token: null, isAuthenticated: false });
  },
}));
