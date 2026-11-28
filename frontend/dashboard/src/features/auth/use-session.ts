import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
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

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Signed out only once the server has really ended the session.
    onSuccess: () => client.setQueryData(KEY, null),
  });
}
