import { useState } from 'react';
import { Link } from 'react-router-dom';

import { RegisterRequestForm } from '@/features/registration/components/register-request-form';
import type { RegisterRequestResponse } from '@/features/registration/types/registration.types';

const onboardingSteps = [
  {
    value: '1',
    title: 'Submit your details',
    description: 'Send your name, contact details, and requested workspace role.'
  },
  {
    value: '2',
    title: 'Manager review',
    description: 'A manager checks the request before an account is activated.'
  },
  {
    value: '3',
    title: 'Start in the right role',
    description: 'Approved users can sign in and land in their assigned workspace.'
  }
];

export function RegisterRequestPage() {
  const [submitted, setSubmitted] =
    useState<RegisterRequestResponse | null>(null);

  return (
    <main className="login-screen registration-screen">
      <div className="login-screen__glow login-screen__glow--left" />
      <div className="login-screen__shell login-screen__shell--registration">
        <section
          className="login-screen__story registration-screen__story"
          aria-label="FacilityOS account request"
        >
          <div className="login-screen__story-glow" />
          <div className="login-screen__brand">
            <BuildingIcon className="login-screen__brand-icon" />
            <span>FacilityOS</span>
          </div>

          <div className="login-screen__intro">
            <div className="login-screen__pill">
              <ShieldIcon />
              <span>Manager-reviewed access</span>
            </div>
            <h1>Request access without breaking facility workflow control.</h1>
            <p>
              New employees and technicians can send their account details to a
              manager for review before sign-in is enabled.
            </p>
          </div>

          <div className="registration-screen__steps" aria-hidden="true">
            {onboardingSteps.map((step) => (
              <div className="registration-screen__step" key={step.value}>
                <span>{step.value}</span>
                <div>
                  <h2>{step.title}</h2>
                  <p>{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="registration-screen__review-card" aria-hidden="true">
            <div className="login-screen__snapshot-top">
              <span className="login-screen__dot-row">
                <span />
                <span />
                <span />
              </span>
              <span className="login-screen__status">Review queue</span>
            </div>
            <div className="registration-screen__review-body">
              <div>
                <span>Registration workflow</span>
                <strong>Manager approval required</strong>
                <p>Role, department, and contact details stay pending until review.</p>
              </div>
              <div className="registration-screen__review-actions">
                <span>Manager verifies</span>
                <span>Account activated</span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="login-screen__access registration-screen__access"
          aria-label="Request account"
        >
          <div className="login-screen__access-glow" />
          {submitted ? (
            <RegistrationSubmitted response={submitted} />
          ) : (
            <RegisterRequestForm onSuccess={setSubmitted} />
          )}
        </section>
      </div>
    </main>
  );
}

function RegistrationSubmitted({
  response
}: {
  response: RegisterRequestResponse;
}) {
  return (
    <section className="login-form registration-form registration-form--success">
      <div className="login-form__header">
        <h2>Request sent</h2>
        <p>
          Your request is waiting for manager approval. You can sign in after
          the account is approved.
        </p>
      </div>

      <div className="registration-form__success-panel">
        <span>Request #{response.id}</span>
        <strong>Status: {response.status}</strong>
      </div>

      <Link className="login-form__submit registration-form__link-button" to="/login">
        <span>Back to sign in</span>
        <ArrowRightIcon />
      </Link>
    </section>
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

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}
