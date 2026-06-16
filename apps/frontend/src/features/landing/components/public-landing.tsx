import { Link } from 'react-router-dom';

type IconName =
  | 'building'
  | 'spark'
  | 'grid'
  | 'file'
  | 'activity'
  | 'users'
  | 'chart'
  | 'check'
  | 'mail'
  | 'phone';

interface StatItem {
  value: string;
  label: string;
  description: string;
}

interface FeatureItem {
  icon: IconName;
  tone: 'violet' | 'amber' | 'lavender' | 'green';
  title: string;
  description: string;
}

interface StepItem {
  title: string;
  description: string;
}

const heroStats: StatItem[] = [
  {
    value: '10,000+',
    label: 'Requests handled',
    description: ''
  },
  {
    value: '< 2h',
    label: 'Average response time',
    description: ''
  },
  {
    value: '95%',
    label: 'Manager satisfaction',
    description: ''
  }
];

const metrics: StatItem[] = [
  {
    value: '128',
    label: 'Requests processed this month',
    description: 'Across HVAC, plumbing, electrical, and general maintenance.'
  },
  {
    value: '96',
    label: 'Resolved within SLA',
    description: 'Managers can spot delays before they become overdue.'
  },
  {
    value: '4.3h',
    label: 'Average resolution time',
    description: 'Faster handoff from request submission to technician assignment.'
  },
  {
    value: '24/7',
    label: 'Operational visibility',
    description: 'Track queue health, progress, and workload in one place.'
  }
];

const features: FeatureItem[] = [
  {
    icon: 'file',
    tone: 'violet',
    title: 'Submit Requests',
    description:
      'Report issues quickly with structured details, clear locations, and optional attachments so triage starts with better information.'
  },
  {
    icon: 'activity',
    tone: 'amber',
    title: 'Track Status',
    description:
      'Follow every request from new to resolved with visible ownership, SLA deadlines, and concise status updates.'
  },
  {
    icon: 'users',
    tone: 'lavender',
    title: 'Technician Assignment',
    description:
      'Balance workload and skills while assigning the right technician to the right job with fewer delays and better accountability.'
  },
  {
    icon: 'chart',
    tone: 'green',
    title: 'Reporting & Analytics',
    description:
      'Understand request trends, overdue risk, and team performance through dashboards built for operational decisions.'
  }
];

const workflowSteps: StepItem[] = [
  {
    title: 'Submit Request',
    description:
      'Employees create a ticket with title, description, location, and photo evidence if needed.'
  },
  {
    title: 'Manager Review',
    description:
      'Managers check urgency, category, and due date in the triage queue before making decisions.'
  },
  {
    title: 'Assign Technician',
    description:
      'The request is assigned to an available technician with the right skills and current capacity.'
  },
  {
    title: 'Resolve & Track',
    description:
      'Teams monitor progress, complete the work, and keep a transparent history for reporting.'
  }
];

const dashboardBullets = [
  {
    title: 'Operational visibility',
    description:
      'Review new requests, in-progress work, waiting parts, and overdue risk from one dashboard.'
  },
  {
    title: 'Smarter triage',
    description:
      'Set priority, assign due dates, and route issues to technicians with the right expertise.'
  },
  {
    title: 'Actionable analytics',
    description:
      'Track trends over time and use reports to improve performance across buildings and teams.'
  }
];

export function PublicLanding() {
  return (
    <div className="public-landing">
      <header className="public-landing__header">
        <div className="public-landing__nav-shell">
          <Link className="public-landing__brand" to="/" aria-label="FacilityOS home">
            <LandingIcon name="building" />
            <span>FacilityOS</span>
          </Link>

          <nav className="public-landing__nav" aria-label="Landing page navigation">
            <a href="#about">About Us</a>
            <a href="#features">Features</a>
            <a href="#contact">Contact</a>
          </nav>

          <Link className="public-landing__header-cta" to="/login">
            <LandingIcon name="spark" />
            <span>Login / Sign up</span>
          </Link>
        </div>
      </header>

      <main className="public-landing__main">
        <section className="public-landing__hero" id="about">
          <div className="public-landing__hero-copy">
            <p className="public-landing__label">
              <LandingIcon name="spark" />
              <span>Facility maintenance made simple</span>
            </p>

            <h1>Manage facility operations smarter, faster, and with full visibility.</h1>
            <p className="public-landing__lead">
              Centralize maintenance requests, triage urgent issues quickly, assign
              technicians with confidence, and keep every building team aligned from
              one system.
            </p>

            <div className="public-landing__hero-actions">
              <Link className="public-landing__button public-landing__button--primary" to="/register-request">
                <span>Get Started</span>
                <ArrowIcon />
              </Link>
              <a className="public-landing__button public-landing__button--secondary" href="#features">
                <LandingIcon name="grid" />
                <span>Explore Features</span>
              </a>
            </div>

            <dl className="public-landing__hero-stats">
              {heroStats.map((item) => (
                <div key={item.label}>
                  <dt>{item.value}</dt>
                  <dd>{item.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="public-landing__hero-visual" aria-label="Manager dashboard preview">
            <DashboardPreview />
          </div>
        </section>

        <section className="public-landing__metric-grid" aria-label="Landing page metrics">
          {metrics.map((item) => (
            <article className="public-landing__metric-card" key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
              <p>{item.description}</p>
            </article>
          ))}
        </section>

        <section className="public-landing__section" id="features">
          <div className="public-landing__section-heading">
            <p>Core platform features</p>
            <h2>Everything teams need to keep buildings running smoothly</h2>
            <span>
              Designed for employees, facility managers, and technicians to collaborate
              around every maintenance request without losing context.
            </span>
          </div>

          <div className="public-landing__feature-grid">
            {features.map((feature) => (
              <article className="public-landing__feature-card" key={feature.title}>
                <div className={`public-landing__feature-icon public-landing__feature-icon--${feature.tone}`}>
                  <LandingIcon name={feature.icon} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <a href="#dashboard">
                  <span>Learn more</span>
                  <ArrowIcon />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="public-landing__section">
          <div className="public-landing__section-heading">
            <p>How it works</p>
            <h2>A simple flow from issue reporting to resolution</h2>
            <span>
              Built to keep requests moving with clear ownership at every stage of the
              maintenance lifecycle.
            </span>
          </div>

          <div className="public-landing__workflow-grid">
            {workflowSteps.map((step, index) => (
              <article className="public-landing__workflow-card" key={step.title}>
                <span>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-landing__dashboard-section" id="dashboard">
          <div className="public-landing__monitor-card" aria-label="Dashboard preview image">
            <MonitorPreview />
          </div>

          <div className="public-landing__dashboard-copy">
            <p className="public-landing__label">Dashboard preview</p>
            <h2>See queue health, SLA risk, and technician workload at a glance</h2>
            <p>
              The platform gives managers a unified view of incoming issues, urgent
              items, and team capacity so they can act quickly without jumping across
              tools.
            </p>

            <ul>
              {dashboardBullets.map((item) => (
                <li key={item.title}>
                  <LandingIcon name="check" />
                  <span>
                    <strong>{item.title}</strong>
                    {item.description}
                  </span>
                </li>
              ))}
            </ul>

            <Link className="public-landing__button public-landing__button--primary" to="/login">
              Login to the platform
            </Link>
          </div>
        </section>
      </main>

      <footer className="public-landing__footer" id="contact">
        <div className="public-landing__footer-inner">
          <div className="public-landing__footer-top">
            <div className="public-landing__footer-brand">
              <Link className="public-landing__brand public-landing__brand--footer" to="/">
                <LandingIcon name="building" />
                <span>FacilityOS</span>
              </Link>
              <p>
                Modernizing facility maintenance with intelligent workflows, faster
                response times, and clearer coordination for every building team.
              </p>
              <address>
                <a href="mailto:hello@facilityos.com">hello@facilityos.com</a>
                <a href="tel:+15551234567">+1 (555) 123-4567</a>
              </address>
              <div className="public-landing__social-links" aria-label="FacilityOS social links">
                <a href="mailto:hello@facilityos.com" aria-label="Email FacilityOS">
                  <LandingIcon name="mail" />
                </a>
                <a href="tel:+15551234567" aria-label="Call FacilityOS">
                  <LandingIcon name="phone" />
                </a>
                <Link to="/login" aria-label="Open FacilityOS login">
                  <LandingIcon name="building" />
                </Link>
              </div>
            </div>

            <div className="public-landing__footer-links" aria-label="Footer navigation">
              <FooterColumn
                title="Product"
                links={[
                  ['Features', '#features'],
                  ['Request Queue', '/manager/queue'],
                  ['Analytics', '/manager/reports'],
                  ['Login', '/login']
                ]}
              />
              <FooterColumn
                title="Company"
                links={[
                  ['About Us', '#about'],
                  ['Contact', '#contact'],
                  ['Support', 'mailto:hello@facilityos.com']
                ]}
              />
              <FooterColumn
                title="Legal"
                links={[
                  ['Privacy Policy', '#contact'],
                  ['Terms of Service', '#contact'],
                  ['Cookie Policy', '#contact']
                ]}
              />
            </div>
          </div>

          <div className="public-landing__footer-bottom">
            <span>&copy; 2025 FacilityOS. All rights reserved.</span>
            <span>Built for facility teams, managers, and technicians.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="public-landing-dashboard">
      <div className="public-landing-dashboard__callout public-landing-dashboard__callout--left">
        <LandingIcon name="activity" />
        <span>
          <small>Urgent tickets</small>
          <strong>12 active triage items</strong>
        </span>
      </div>
      <div className="public-landing-dashboard__callout public-landing-dashboard__callout--right">
        Manager dashboard preview
      </div>
      <div className="public-landing-dashboard__callout public-landing-dashboard__callout--bottom">
        <LandingIcon name="users" />
        <span>
          <small>Technician coverage</small>
          <strong>8 teams available today</strong>
        </span>
      </div>

      <div className="public-landing-dashboard__chrome">
        <span />
        <span />
        <span />
        <p>Manager dashboard preview</p>
      </div>

      <div className="public-landing-dashboard__app">
        <aside>
          <strong>FacilityOS</strong>
          <span className="is-active">Dashboard</span>
          <span>Queue</span>
          <span>Teams</span>
          <span>Reports</span>
        </aside>
        <section>
          <div className="public-landing-dashboard__toolbar">
            <span>Search requests</span>
            <span>May 2026</span>
          </div>
          <div className="public-landing-dashboard__body">
            <div className="public-landing-dashboard__panel">
              <p>Requests by status</p>
              <div className="public-landing-dashboard__bars">
                {[46, 72, 98, 58, 44, 31].map((height) => (
                  <span key={height} style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>
            <div className="public-landing-dashboard__panel">
              <p>Capacity load</p>
              <div className="public-landing-dashboard__donut">
                <span>69%</span>
              </div>
            </div>
            <div className="public-landing-dashboard__summary">
              <span>
                <strong>128</strong>
                Open requests
              </span>
              <span>
                <strong>2.6 days</strong>
                Median age
              </span>
              <span>
                <strong>15</strong>
                Overdue
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function MonitorPreview() {
  return (
    <div className="public-landing-monitor">
      <div className="public-landing-monitor__screen">
        <div className="public-landing-monitor__top">
          <span>Maintenance Dashboard</span>
          <span>Live queue</span>
        </div>
        <div className="public-landing-monitor__stats">
          <span>98%</span>
          <span>42%</span>
          <span>14h</span>
        </div>
        <div className="public-landing-monitor__grid">
          <div className="public-landing-monitor__bars">
            {[62, 48, 72, 54, 67, 41].map((height) => (
              <span key={height} style={{ height: `${height}%` }} />
            ))}
          </div>
          <div className="public-landing-monitor__table">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="public-landing-monitor__line" />
        </div>
      </div>
      <div className="public-landing-monitor__stand" />
    </div>
  );
}

function FooterColumn({
  title,
  links
}: {
  title: string;
  links: Array<[string, string]>;
}) {
  return (
    <div className="public-landing__footer-column">
      <h2>{title}</h2>
      {links.map(([label, href]) =>
        href.startsWith('/') ? (
          <Link key={label} to={href}>
            {label}
          </Link>
        ) : (
          <a key={label} href={href}>
            {label}
          </a>
        )
      )}
    </div>
  );
}

function LandingIcon({ name }: { name: IconName }) {
  const iconProps = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
    focusable: false
  };

  switch (name) {
    case 'building':
      return (
        <svg {...iconProps}>
          <path d="M4 20V8.5L12 4l8 4.5V20" />
          <path d="M8 20V11h8v9" />
          <path d="M10 14h4" />
          <path d="M10 17h4" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...iconProps}>
          <path d="M12 3v5" />
          <path d="M12 16v5" />
          <path d="M3 12h5" />
          <path d="M16 12h5" />
          <path d="m6.5 6.5 3 3" />
          <path d="m14.5 14.5 3 3" />
          <path d="m17.5 6.5-3 3" />
          <path d="m9.5 14.5-3 3" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...iconProps}>
          <path d="M4 4h6v6H4z" />
          <path d="M14 4h6v6h-6z" />
          <path d="M4 14h6v6H4z" />
          <path d="M14 14h6v6h-6z" />
        </svg>
      );
    case 'file':
      return (
        <svg {...iconProps}>
          <path d="M7 3h7l4 4v14H7z" />
          <path d="M14 3v5h4" />
          <path d="M9 14h6" />
          <path d="M12 11v6" />
        </svg>
      );
    case 'activity':
      return (
        <svg {...iconProps}>
          <path d="M4 13h4l2-6 4 10 2-4h4" />
        </svg>
      );
    case 'users':
      return (
        <svg {...iconProps}>
          <path d="M16 19c0-2.2-1.8-4-4-4s-4 1.8-4 4" />
          <path d="M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
          <path d="M20 19c0-1.7-1-3.1-2.4-3.7" />
          <path d="M17 6.2a2.5 2.5 0 0 1 0 4.6" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...iconProps}>
          <path d="M5 19V5" />
          <path d="M5 19h15" />
          <path d="M9 16v-5" />
          <path d="M13 16V8" />
          <path d="M17 16v-3" />
        </svg>
      );
    case 'check':
      return (
        <svg {...iconProps}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...iconProps}>
          <path d="M4 6h16v12H4z" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case 'phone':
      return (
        <svg {...iconProps}>
          <path d="M8 4h4l1 5-3 1c1 2.6 2.5 4.1 5 5l1-3 5 1v4c0 1.2-1 2-2 2C11 19 5 13 5 6c0-1.2.8-2 3-2Z" />
        </svg>
      );
    default:
      return null;
  }
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M5 12h13" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}
