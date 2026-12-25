import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAppSelector } from 'app/config/store';
import SignIn from './sign-in';

export const Login = () => {
  const isAuthenticated = useAppSelector(state => state.authentication.isAuthenticated);
  const pageLocation = useLocation();

  const { from } = pageLocation.state || { from: { pathname: '/', search: pageLocation.search } };
  return isAuthenticated ? <Navigate to={from} replace /> : <SignIn />;
};

export default Login;
