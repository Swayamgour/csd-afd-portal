import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginForm from '../features/auth/LoginForm.jsx';
import OTPVerification from '../features/auth/OTPVerification.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleNavigatePath, isPathAllowedForRole } from '../permissions/roles.js';
import AuthArt from './AuthArt';
import { useTranslation } from '../i18n/index.js';

export default function Login() {
  const { isAuthenticated, user, loading } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState('login'); // 'login' | 'otp'
  const [sessionData, setSessionData] = useState(null);

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      const dest =
        redirect && redirect.startsWith('/') && !redirect.startsWith('//') && isPathAllowedForRole(user.role, redirect)
          ? redirect
          : getRoleNavigatePath(user.role);
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, user, loading, navigate]);

  const handleNeedOtp = (data) => {
    setSessionData(data);
    setStep('otp');
  };

  return (
    <div className="wrap auth">
      <AuthArt
        title={t('auth.login.artTitle')}
        text={t('auth.login.artText')}
      />

      {step === 'login' ? (
        <LoginForm onNeedOtp={handleNeedOtp} />
      ) : (
        <OTPVerification sessionData={sessionData} onBack={() => setStep('login')} />
      )}
    </div>
  );
}