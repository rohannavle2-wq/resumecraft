import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner } from '../components/ui';
import { useAuth } from '../lib/auth';

/** Landing point after Google's redirect: the refresh cookie is already set. */
export default function AuthCallback() {
  const { refreshUser, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    refreshUser()
      .catch(() => undefined)
      .finally(() => {
        window.setTimeout(() => navigate(user ? '/dashboard' : '/login?error=google_profile', { replace: true }), 400);
      });
  }, [refreshUser, navigate, user]);

  return (
    <div className="grid min-h-[50vh] place-items-center">
      <div className="flex items-center gap-2 text-sm text-navy-500">
        <Spinner /> Finishing sign-in…
      </div>
    </div>
  );
}
