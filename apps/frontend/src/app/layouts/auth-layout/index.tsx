import { Outlet, useLocation } from 'react-router-dom';

export function AuthLayout() {
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  if (normalizedPath === '/login' || normalizedPath === '/register-request') {
    return <Outlet />;
  }

  return (
    <div className="auth-layout">
      <div className="auth-layout__panel">
        <p className="eyebrow">shared entry point</p>
        <h1>Secure maintenance workflows for every building team</h1>
        <p>
          Sign in once, then continue in the workspace assigned to your role.
        </p>
      </div>

      <div className="auth-layout__card">
        <Outlet />
      </div>
    </div>
  );
}
