import { Form, Formik } from "formik";
import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { z } from "zod";
import { useBrand, useTabTitle } from "@/features/salon/use-brand";
import { AuthError } from "@/services/auth-api";
import { LoginField } from "./login-field";
import { useDemo, useLogin, useSession } from "./use-session";

const schema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

function validate(values: { email: string; password: string }) {
  const result = schema.safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
}

function errorText(error: unknown): string {
  const status = error instanceof AuthError ? error.status : -1;
  if (status === 401) return "Email or password is incorrect.";
  if (status === 429)
    return "Too many attempts. Wait 15 minutes and try again.";
  if (status === 0)
    return "Cannot reach the backend. Check that it is running.";
  if (status === 408)
    return "The server is taking too long, probably a slow database connection. Please try again.";
  return "Sign-in failed. Please try again.";
}

export function LoginPage() {
  const session = useSession();
  const signIn = useLogin();
  const demo = useDemo();
  const [showPassword, setShowPassword] = useState(false);
  const from = useLocation().state?.from;

  const brand = useBrand();
  useTabTitle("Sign in");

  if (session.data) {
    return <Navigate to={typeof from === "string" ? from : "/"} replace />;
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-end bg-linear-to-br from-rose-dark to-rose-deep p-12 text-white lg:flex">
        <p className="text-4xl font-semibold">{brand.name}</p>
        <p className="mt-3 max-w-sm text-blush">
          Manage your bookings, services and website in one place.
        </p>
      </div>
      <main className="flex items-center justify-center p-4 sm:p-8">
        <div className="animate-rise w-full max-w-sm rounded-3xl bg-white p-6 shadow-md sm:p-8">
          <p className="font-semibold text-rose-deep lg:hidden">{brand.name}</p>
          <h1 className="mt-1 text-2xl font-semibold">Sign in</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Use your admin email and password.
          </p>
          <Formik
            initialValues={{ email: "", password: "" }}
            validate={validate}
            validateOnChange={false}
            onSubmit={async (values) => {
              // The mutation keeps the error for display.
              await signIn.mutateAsync(values).catch(() => {});
            }}
          >
            {({ isSubmitting }) => (
              <Form noValidate className="mt-6 grid gap-4">
                <LoginField
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="username"
                />
                <LoginField
                  name="password"
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                />
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={() => setShowPassword((shown) => !shown)}
                    className="h-5 w-5 accent-rose-dark"
                  />
                  Show password
                </label>
                {signIn.isError && (
                  <p role="alert" className="rounded-2xl bg-blush p-3 text-sm">
                    {errorText(signIn.error)}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-12 rounded-full bg-rose-dark font-semibold text-white transition hover:bg-rose-deep disabled:cursor-wait disabled:opacity-60"
                >
                  {isSubmitting ? "Signing in…" : "Sign in"}
                </button>
              </Form>
            )}
          </Formik>
          {demo.available && (
            <div className="mt-6 border-t border-sand pt-6 text-center">
              <p className="text-sm text-ink-soft">
                Just looking? Explore the dashboard without an account.
              </p>
              {demo.start.isError && (
                <p
                  role="alert"
                  className="mt-3 rounded-2xl bg-blush p-3 text-sm"
                >
                  {errorText(demo.start.error)}
                </p>
              )}
              <button
                type="button"
                disabled={demo.start.isPending}
                onClick={() => demo.start.mutate()}
                className="mt-3 min-h-12 w-full rounded-full border-2 border-rose-dark font-semibold text-rose-dark transition hover:bg-blush disabled:cursor-wait disabled:opacity-60"
              >
                {demo.start.isPending ? "Opening the demo…" : "Try the demo"}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
