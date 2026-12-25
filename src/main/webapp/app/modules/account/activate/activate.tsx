import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from 'reactstrap';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { activateAction, reset } from './activate.reducer';

const successAlert = (
  <Alert color="success">
    Your account is ready.{' '}
    <Link to="/login" className="alert-link">
      Sign in
    </Link>
  </Alert>
);

const failureAlert = (
  <Alert color="danger">
    This activation link didn&apos;t work. It may have been used already.{' '}
    <Link to="/account/register" className="alert-link">
      Create an account
    </Link>
  </Alert>
);

export const ActivatePage = () => {
  const dispatch = useAppDispatch();

  const [searchParams] = useSearchParams();

  useEffect(() => {
    const key = searchParams.get('key');

    dispatch(activateAction(key));
    return () => {
      dispatch(reset());
    };
  }, []);

  const { activationSuccess, activationFailure } = useAppSelector(state => state.activate);

  return (
    <div className="page account-page">
      <h1 className="mb-4">Activate your account</h1>
      {activationSuccess ? successAlert : undefined}
      {activationFailure ? failureAlert : undefined}
    </div>
  );
};

export default ActivatePage;
