import { useState } from "react";
import AuthFeedback from "../components/auth/AuthFeedback.jsx";
import AuthPageLayout from "../components/auth/AuthPageLayout.jsx";
import FormField from "../components/auth/FormField.jsx";
import useAuthAction from "../hooks/useAuthAction.js";
import { registerWithEmail } from "../services/authService.js";
import { validateRegistration } from "../utils/authValidation.js";

const inputClassName =
  "w-full rounded-xl border border-[#dce3da] bg-white px-4 py-3 text-sm text-[#233b2d] outline-none transition placeholder:text-[#9aa49a] focus:border-[#66814d] focus:ring-4 focus:ring-[#66814d]/10";

const initialValues = {
  fullName: "",
  email: "",
  password: "",
  phoneNumber: "",
  accountRole: "",
  city: "",
  acceptedTerms: false,
};

const roles = [
  {
    value: "donor",
    label: "Donor",
    description: "I have surplus food to share.",
  },
  {
    value: "receiver",
    label: "Receiver",
    description: "I’m looking for food for my community.",
  },
];

export default function RegisterPage() {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const { isLoading, error, success, run, clearFeedback } = useAuthAction();

  function updateField(event) {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    clearFeedback();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateRegistration(values);
    setFieldErrors(errors);
    clearFeedback();

    if (Object.keys(errors).length > 0) {
      return;
    }

    const registered = await run(
      () => registerWithEmail(values),
      ({ confirmationRequired, email }) =>
        confirmationRequired
          ? `Account created. Check ${email || values.email} for a confirmation link before signing in.`
          : "Your account is ready. You can now sign in.",
    );

    if (registered) {
      setValues(initialValues);
      setShowPassword(false);
    }
  }

  return (
    <AuthPageLayout
      alternateLinkLabel="Sign in"
      alternateLinkTo="/login"
      alternatePrompt="Already have an account?"
      description="Create an account to share surplus food or find food for your community."
      eyebrow="Join the community"
      title="Create your account"
    >
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <AuthFeedback error={error} success={success} />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            error={fieldErrors.fullName}
            id="fullName"
            label="Full name"
          >
            {({ descriptionId, invalid }) => (
              <input
                aria-describedby={descriptionId}
                aria-invalid={invalid}
                autoComplete="name"
                className={inputClassName}
                id="fullName"
                maxLength={100}
                name="fullName"
                onChange={updateField}
                placeholder="Your full name"
                required
                type="text"
                value={values.fullName}
              />
            )}
          </FormField>

          <FormField
            error={fieldErrors.email}
            id="email"
            label="Email address"
          >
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
            hint="Use at least 8 characters."
            id="password"
            label="Password"
          >
            {({ descriptionId, invalid }) => (
              <div className="relative">
                <input
                  aria-describedby={descriptionId}
                  aria-invalid={invalid}
                  autoComplete="new-password"
                  className={`${inputClassName} pr-20`}
                  id="password"
                  maxLength={72}
                  minLength={8}
                  name="password"
                  onChange={updateField}
                  placeholder="Create a password"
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

          <FormField
            error={fieldErrors.phoneNumber}
            hint="Include your country code if you are outside Pakistan."
            id="phoneNumber"
            label="Phone number"
          >
            {({ descriptionId, invalid }) => (
              <input
                aria-describedby={descriptionId}
                aria-invalid={invalid}
                autoComplete="tel"
                className={inputClassName}
                id="phoneNumber"
                name="phoneNumber"
                onChange={updateField}
                placeholder="+92 300 1234567"
                required
                type="tel"
                value={values.phoneNumber}
              />
            )}
          </FormField>

          <FormField error={fieldErrors.city} id="city" label="City">
            {({ descriptionId, invalid }) => (
              <input
                aria-describedby={descriptionId}
                aria-invalid={invalid}
                autoComplete="address-level2"
                className={inputClassName}
                id="city"
                maxLength={80}
                name="city"
                onChange={updateField}
                placeholder="Your city"
                required
                type="text"
                value={values.city}
              />
            )}
          </FormField>
        </div>

        <fieldset
          aria-describedby={fieldErrors.accountRole ? "accountRole-error" : undefined}
          aria-invalid={Boolean(fieldErrors.accountRole)}
        >
          <legend className="mb-2 text-sm font-semibold text-[#344a3a]">
            I’m joining as <span aria-hidden="true">*</span>
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {roles.map((role) => (
              <label
                className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                  values.accountRole === role.value
                    ? "border-[#66814d] bg-[#f3f7ef] ring-2 ring-[#66814d]/10"
                    : "border-[#dce3da] bg-white hover:border-[#afbea7]"
                }`}
                key={role.value}
              >
                <input
                  checked={values.accountRole === role.value}
                  className="mt-1 h-4 w-4 accent-[#315d3f]"
                  name="accountRole"
                  onChange={updateField}
                  required
                  type="radio"
                  value={role.value}
                />
                <span>
                  <span className="block text-sm font-semibold text-[#2b4433]">
                    {role.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-[#748075]">
                    {role.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {fieldErrors.accountRole && (
            <p className="mt-1.5 text-sm text-[#a33c36]" id="accountRole-error">
              {fieldErrors.accountRole}
            </p>
          )}
        </fieldset>

        <div>
          <label className="flex items-start gap-3 text-sm leading-6 text-[#58675c]">
            <input
              aria-describedby={
                fieldErrors.acceptedTerms ? "acceptedTerms-error" : undefined
              }
              aria-invalid={Boolean(fieldErrors.acceptedTerms)}
              checked={values.acceptedTerms}
              className="mt-1 h-4 w-4 shrink-0 accent-[#315d3f]"
              name="acceptedTerms"
              onChange={updateField}
              required
              type="checkbox"
            />
            <span>
              I agree to follow the FoodShare community guidelines and handle
              shared food responsibly.
            </span>
          </label>
          {fieldErrors.acceptedTerms && (
            <p className="mt-1.5 text-sm text-[#a33c36]" id="acceptedTerms-error">
              {fieldErrors.acceptedTerms}
            </p>
          )}
        </div>

        <p className="text-xs leading-5 text-[#788278]">
          Registration is available for Donors and Receivers only. Admin
          accounts are created through a trusted administrative process.
        </p>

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
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>
    </AuthPageLayout>
  );
}
