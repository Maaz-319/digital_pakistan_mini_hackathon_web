import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthFeedback from "../components/auth/AuthFeedback.jsx";
import AuthPageLayout from "../components/auth/AuthPageLayout.jsx";
import FormField from "../components/auth/FormField.jsx";
import useAuthAction from "../hooks/useAuthAction.js";
import { signInWithEmail } from "../services/authService.js";
import { validateLogin } from "../utils/authValidation.js";

const inputClassName =
  "w-full rounded-xl border border-[#dce3da] bg-white px-4 py-3 text-sm text-[#233b2d] outline-none transition placeholder:text-[#9aa49a] focus:border-[#66814d] focus:ring-4 focus:ring-[#66814d]/10";

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const { isLoading, error, success, run, clearFeedback } = useAuthAction();

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    clearFeedback();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateLogin(values);
    setFieldErrors(errors);
    clearFeedback();

    if (Object.keys(errors).length > 0) {
      return;
    }

    const user = await run(
      () => signInWithEmail(values),
      "You’re signed in. Loading your role-based dashboard…",
    );

    if (user) {
      navigate("/auth/redirect", {
        replace: true,
        state: { from: location.state?.from },
      });
    }
  }

  return (
    <AuthPageLayout
      alternateLinkLabel="Create an account"
      alternateLinkTo="/register"
      alternatePrompt="New to FoodShare?"
      description="Sign in to continue coordinating food sharing with your community."
      eyebrow="Welcome back"
      title="Sign in to FoodShare"
    >
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <AuthFeedback error={error} success={success} />

        <FormField error={fieldErrors.email} id="email" label="Email address">
          {({ descriptionId, invalid }) => (
            <input
              aria-describedby={descriptionId}
              aria-invalid={invalid}
              autoComplete="email"
              className={inputClassName}
              id="email"
              name="email"
              onChange={updateField}
              placeholder="you@example.com"
              required
              type="email"
              value={values.email}
            />
          )}
        </FormField>

        <FormField
          error={fieldErrors.password}
          id="password"
          label="Password"
        >
          {({ descriptionId, invalid }) => (
            <div className="relative">
              <input
                aria-describedby={descriptionId}
                aria-invalid={invalid}
                autoComplete="current-password"
                className={`${inputClassName} pr-20`}
                id="password"
                name="password"
                onChange={updateField}
                placeholder="Enter your password"
                required
                type={showPassword ? "text" : "password"}
                value={values.password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-3 my-auto h-9 rounded-lg px-2 text-xs font-semibold text-[#52704e] hover:bg-[#f2f5ef]"
                onClick={() => setShowPassword((shown) => !shown)}
                type="button"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          )}
        </FormField>

        <button
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f4937] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#163829] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>
    </AuthPageLayout>
  );
}
