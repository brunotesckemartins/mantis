// mobile/src/contexts/AuthContext.tsx
import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from '../api/secureStore';
import api, { setUnauthorizedHandler } from '../api/client';
import { registerForPushNotificationsAsync } from '../utils/notifications';
import { getApiErrorMessage } from '../utils/apiError';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'requester' | 'technician' | 'manager';
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const clearSession = async () => {
    await SecureStore.deleteItemAsync('mantis_token');
    await SecureStore.deleteItemAsync('mantis_user');
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession().catch(console.error);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    async function loadStorageData() {
      try {
        const storedToken = await SecureStore.getItemAsync('mantis_token');
        const storedUser = await SecureStore.getItemAsync('mantis_user');

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);

          // Valida se o token ainda e aceito pela API
          api.get('/api/v1/profile').catch((err) => {
            if (err?.response?.status === 401) {
              clearSession().catch(console.error);
            }
          });

          // Tenta registrar o push token em segundo plano sem travar o app
          if (Platform.OS !== 'web') {
            registerForPushNotificationsAsync()
              .then((pushToken) => {
                if (pushToken) {
                  api.patch('/api/v1/profile/push_token', { push_token: pushToken }).catch(console.error);
                }
              })
              .catch(() => {});
          }
        } else if (storedToken || storedUser) {
          await clearSession();
        }
      } catch (error) {
        console.error('Erro ao carregar dados do storage', error);
        await clearSession().catch(() => {});
      } finally {
        setLoading(false);
      }
    }
    loadStorageData();
  }, []);

  async function signIn(email: string, pass: string) {
    try {
      const response = await api.post('/auth/login', {
        user: { email, password: pass }
      });

      const token = response.headers['authorization']?.split(' ')[1];
      const loggedUser = response.data.user;

      if (token && loggedUser) {
        await SecureStore.setItemAsync('mantis_token', token);
        await SecureStore.setItemAsync('mantis_user', JSON.stringify(loggedUser));
        setUser(loggedUser);

        // Tenta registrar o push token em segundo plano após o login
        if (Platform.OS !== 'web') {
          registerForPushNotificationsAsync()
            .then((pushToken) => {
              if (pushToken) {
                api
                  .patch(
                    '/api/v1/profile/push_token',
                    { push_token: pushToken },
                    { headers: { Authorization: `Bearer ${token}` } },
                  )
                  .catch(console.error);
              }
            })
            .catch(() => {});
        }
      } else {
        throw new Error('Token ou usuário não retornados pela API.');
      }
    } catch (error: any) {
      console.error('ERRO NO LOGIN:', error);
      const rawData = error.response?.data;
      const msg =
        typeof rawData === 'string' && rawData.trim()
          ? rawData
          : getApiErrorMessage(error, error.message || 'Erro ao fazer login.');
      throw new Error(msg);
    }
  }

  async function signOut() {
    try {
      await api.delete('/auth/logout').catch(() => {});
      await clearSession();

      if (Platform.OS === 'web') {
        window.location.reload();
      }
    } catch (error) {
      console.error('Erro ao fazer logout', error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};