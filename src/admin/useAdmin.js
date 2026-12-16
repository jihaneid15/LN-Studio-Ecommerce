import { useEffect, useRef, useState } from 'react';
import { createAdminClient } from '../lib/supabase.js';
import { verifyAdmin } from './access.js';

const client = createAdminClient();
const unavailable = 'Administrator access is unavailable. Check your connection and try again.';
const denied = 'Unable to sign in. Check your credentials and administrator access.';

function navigate(path) {
  if (location.pathname !== path) history.replaceState(null, '', path);
}

export default function useAdmin() {
  const [email, setEmail] = useState(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  const version = useRef(0);
  const signingOut = useRef(false);
  const authorized = useRef(false);

  async function logout(reason = '') {
    signingOut.current = true;
    authorized.current = false;
    version.current++;
    setEmail(null);
    setBusy(true);
    navigate('/admin/login');
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setMessage(reason);
    } catch {
      setMessage('Could not confirm server sign-out. Close this tab before leaving the device.');
    } finally {
      signingOut.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    document.title = 'Admin | L&N Studio';
    if (!client) {
      navigate('/admin/login');
      setMessage('Administrator sign-in is unavailable. Contact the store owner.');
      setBusy(false);
      return;
    }
    let timer;
    async function check(id, userId) {
      if (id !== version.current) return;
      try {
        const verified = await verifyAdmin(client);
        if (id !== version.current) return;
        if (!verified) return logout(denied);
        authorized.current = userId;
        setEmail(verified);
        setMessage('');
        setBusy(false);
        navigate('/admin');
      } catch {
        if (id === version.current) logout(unavailable);
      }
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (signingOut.current) return;
      const id = ++version.current;
      const sameUser = authorized.current && authorized.current === session?.user?.id;
      if (!sameUser || event === 'SIGNED_OUT') authorized.current = false;
      clearTimeout(timer);
      if (!session || event === 'SIGNED_OUT') {
        setEmail(null);
        setBusy(false);
        navigate('/admin/login');
        return;
      }
      // Focus and token refresh can repeat SIGNED_IN during an edit.
      if (!sameUser) {
        setEmail(null);
        setBusy(true);
      }
      // Run outside the Auth callback so the SDK can release its session lock.
      timer = setTimeout(() => check(id, session.user.id), 0);
    });
    const recheck = () => {
      if (authorized.current && !document.hidden) check(++version.current, authorized.current);
    };
    const interval = setInterval(recheck, 60000);
    window.addEventListener('focus', recheck);
    window.addEventListener('pageshow', recheck);
    return () => {
      version.current++;
      clearTimeout(timer);
      clearInterval(interval);
      subscription.unsubscribe();
      window.removeEventListener('focus', recheck);
      window.removeEventListener('pageshow', recheck);
    };
  }, []);

  async function login(event) {
    event.preventDefault();
    if (busy || !client) return;
    const form = event.currentTarget;
    const credentials = { email: form.email.value.trim(), password: form.password.value };
    form.password.value = '';
    setBusy(true);
    setMessage('');
    try {
      const { error, data } = await client.auth.signInWithPassword(credentials);
      if (!error && data.session) return; // The subscription verifies membership.
      setMessage(error?.status === 429 ? 'Too many attempts. Please try again later.' : denied);
    } catch {
      setMessage(unavailable);
    }
    setBusy(false);
  }
  return { email, busy, message, login, logout, configured: Boolean(client), client };
}
