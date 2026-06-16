import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLogin } from '@/features/auth/hooks/use-login';
import type { LoginRequest } from '@/features/auth/types/auth.types';
import {
  hasLoginValidationErrors,
  validateLoginRequest
} from '@/features/auth/validation/login.schema';

const initialValues: LoginRequest = {
  identifier: '',
  password: ''
};

const featureHighlights = [
  {
    icon: DashboardIcon,
    title: 'Unified dashboards',
    description:
      'See queue health, priorities, and technician workload in one place.'
  },
  {
    icon: TeamIcon,
    title: 'Role-based access',
    description:
      'Managers, technicians, and staff each land in the right workflow after login.'
  },
  {
    icon: ClockIcon,
    title: 'Faster response',
    description:
      'Spot urgent issues early and keep work progressing within SLA.'
  }
];

const snapshotStats = [
  { value: '48', label: 'Open requests' },
  { value: '6', label: 'SLA risk' },
  { value: '8', label: 'Techs available' }
];

const chartBars = [58, 74, 43, 80, 55, 68];

export function LoginForm() {
  const [values, setValues] = useState<LoginRequest>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<
    ReturnType<typeof validateLoginRequest>
  >({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLogin();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateLoginRequest(values);
    setFieldErrors(nextErrors);
    setGlobalError(null);

    if (hasLoginValidationErrors(nextErrors)) {
      return;
    }

    try {
      await loginMutation.mutateAsync({
        identifier: values.identifier.trim(),
        password: values.password
      });
    } catch (error) {
      setGlobalError(
        error instanceof Error ? error.message : 'Unable to sign in.'
      );
    }
  }

  return (
    <main className="login-screen">
      <div className="login-screen__glow login-screen__glow--left" />
      <div className="login-screen__shell">
        <section className="login-screen__story" aria-label="FacilityOS login">
          <div className="login-screen__story-glow" />
          <div className="login-screen__brand">
            <BuildingIcon className="login-screen__brand-icon" />
            <span>FacilityOS</span>
          </div>

          <div className="login-screen__intro">
            <div className="login-screen__pill">
              <ShieldIcon />
              <span>Secure access for internal teams</span>
            </div>
            <h1>Keep facility operations clear, coordinated, and always moving.</h1>
            <p>
              Sign in to manage maintenance requests, assign technicians,
              monitor SLA risk, and track every task across your building
              operations.
            </p>
          </div>

          <div className="login-screen__features">
            {featureHighlights.map((item) => {
              const Icon = item.icon;

              return (
                <div className="login-screen__feature" key={item.title}>
                  <span className="login-screen__feature-icon">
                    <Icon />
                  </span>
                  <div>
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="login-screen__snapshot" aria-hidden="true">
            <div className="login-screen__snapshot-top">
              <span className="login-screen__dot-row">
                <span />
                <span />
                <span />
              </span>
              <span className="login-screen__status">System active</span>
            </div>

            <div className="login-screen__snapshot-card">
              <div className="login-screen__snapshot-heading">
                <div>
                  <h2>Today's maintenance snapshot</h2>
                  <p>Quick view for facility managers</p>
                </div>
                <span>12 new</span>
              </div>

              <div className="login-screen__snapshot-stats">
                {snapshotStats.map((item) => (
                  <div key={item.label}>
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="login-screen__chart">
                {chartBars.map((height, index) => (
                  <span key={`${height}-${index}`} style={{ height }} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="login-screen__access" aria-label="Sign in">
          <div className="login-screen__access-glow" />
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="login-form__header">
              <h2>Welcome back</h2>
              <p>Sign in to manage your facility operations efficiently.</p>
            </div>

            {globalError ? (
              <div className="auth-form__error" role="alert">
                {globalError}
              </div>
            ) : null}

            <label className="login-form__field" htmlFor="identifier">
              <span>Email or Username</span>
              <span className="login-form__control">
                <MailIcon />
                <input
                  aria-describedby={
                    fieldErrors.identifier ? 'identifier-error' : undefined
                  }
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  autoCapitalize="none"
                  autoComplete="username"
                  id="identifier"
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      identifier: event.target.value
                    }))
                  }
                  placeholder="Email or username"
                  required
                  spellCheck={false}
                  type="text"
                  value={values.identifier}
                />
              </span>
              {fieldErrors.identifier ? (
                <span className="login-form__error" id="identifier-error">
                  {fieldErrors.identifier}
                </span>
              ) : null}
            </label>

            <label className="login-form__field" htmlFor="password">
              <span>Password</span>
              <span className="login-form__control">
                <LockIcon />
                <input
                  aria-describedby={
                    fieldErrors.password ? 'password-error' : undefined
                  }
                  aria-invalid={Boolean(fieldErrors.password)}
                  autoComplete="current-password"
                  id="password"
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      password: event.target.value
                    }))
                  }
                  placeholder="Password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={values.password}
                />
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="login-form__icon-button"
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                </button>
              </span>
              {fieldErrors.password ? (
                <span className="login-form__error" id="password-error">
                  {fieldErrors.password}
                </span>
              ) : null}
            </label>

            <div className="login-form__options">
              <label className="login-form__remember">
                <input
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  type="checkbox"
                />
                <span>Remember me</span>
              </label>
              <a href="mailto:support@facilityos.com?subject=FacilityOS%20password%20reset">
                Forgot password?
              </a>
            </div>

            <button
              className="login-form__submit"
              disabled={loginMutation.isPending}
              type="submit"
            >
              <span>{loginMutation.isPending ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRightIcon />
            </button>

            <Link
              className="login-form__account-note login-form__account-note--link"
              to="/register-request"
            >
              <span className="login-form__account-icon">
                <UserPlusIcon />
              </span>
              <div>
                <h3>Don't have an account?</h3>
                <p>Your account will be provided by the system administrator.</p>
              </div>
            </Link>

            <p className="login-form__support">
              Having trouble logging in?{' '}
              <a href="mailto:support@facilityos.com">Contact IT Support</a>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      viewBox="0 0 24 24"
    >
      <path d="M3 21h18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path
        d="M5 21V9a2 2 0 0 1 2-2h4v14"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M11 21V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v16"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path d="M8 11h.01M8 15h.01M15 7h.01M15 11h.01M15 15h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path
        d="M12 3 5 6v5c0 4.6 2.9 8.7 7 10 4.1-1.3 7-5.4 7-10V6l-7-3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path d="m9.5 12 1.7 1.7 3.6-3.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M4 4h6v6H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 14h6v6H4z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function TeamIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M16 19c0-2.2-1.8-4-4-4s-4 1.8-4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" strokeWidth="2" />
      <path d="M20 19c0-1.7-1.1-3.1-2.6-3.7M17 5.2a3 3 0 0 1 0 5.6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" stroke="currentColor" strokeWidth="2" />
      <path d="M12 6v6l4 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M4 6h16v12H4z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="m4 7 8 6 8-6" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M6 10h12v10H6z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M8 10V8a4 4 0 1 1 8 0v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 14v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="m3 3 18 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M10.7 10.7a2 2 0 0 0 2.6 2.6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M9.1 5.4A10.7 10.7 0 0 1 12 5c5 0 8.5 4.2 9.5 6-.4.7-1.2 1.8-2.4 2.9M6.6 6.6C4.5 8 3.2 10 2.5 11c1 1.8 4.5 6 9.5 6 1.2 0 2.3-.2 3.3-.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function UserPlusIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M16 21c0-2.2-1.8-4-4-4s-4 1.8-4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" strokeWidth="2" />
      <path d="M19 8v6m3-3h-6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}
