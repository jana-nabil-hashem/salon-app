import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  demoAvailable,
  demoLogin,
  login,
  logout,
  restoreSession,
  type Session,
} from "@/services/auth-api";

const KEY = ["session"];

/**
 * The current session, or null when signed out. The access token is kept in
 * memory only, and renewed before its 15 minutes end.
 */
export function useSession() {
  return useQuery({
    queryKey: KEY,
    queryFn: restoreSession,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: (query) => (query.state.data ? 12 * 60 * 1000 : false),
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      login(input.email, input.password),
    onSuccess: (session: Session) => client.setQueryData(KEY, session),
  });
}

/** "Try the demo": only offered when the backend has a demo account. */
export function useDemo() {
  const client = useQueryClient();
  const available = useQuery({
    queryKey: ["demo-available"],
    queryFn: demoAvailable,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
  const start = useMutation({
    mutationFn: demoLogin,
    onSuccess: (session: Session) => client.setQueryData(KEY, session),
  });
  return { available: available.data === true, start };
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Signed out only once the server has really ended the session.
    onSuccess: () => client.setQueryData(KEY, null),
  });
}
