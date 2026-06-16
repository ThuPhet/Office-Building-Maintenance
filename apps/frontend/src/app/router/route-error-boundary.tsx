import { useRouteError } from 'react-router-dom';

import { ServerErrorPage } from '@/pages/errors/server-error-page';

export function RouteErrorBoundary() {
  const error = useRouteError();

  console.error(error);

  return <ServerErrorPage />;
}
