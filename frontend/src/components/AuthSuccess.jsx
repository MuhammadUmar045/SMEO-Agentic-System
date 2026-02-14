import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AuthSuccess() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let token = params.get('access_token') || params.get('token');

    if (!token && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      token = hashParams.get('access_token') || hashParams.get('token');
    }

    if (token) {
      localStorage.setItem('access_token', token);
      // clean url and redirect
      window.history.replaceState({}, document.title, '/dashboard');
      navigate('/dashboard');
    } else {
      navigate('/signin');
    }
  }, [navigate]);

  return <div style={{padding:40,color:'#e2e2e2'}}>Signing you in…</div>;
}
