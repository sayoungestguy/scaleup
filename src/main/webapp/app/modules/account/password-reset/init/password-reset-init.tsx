import React, { useEffect } from 'react';
import { ValidatedField, ValidatedForm, isEmail } from 'react-jhipster';
import { Button } from 'reactstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { handlePasswordResetInit, reset } from '../password-reset.reducer';
import { useAppDispatch, useAppSelector } from 'app/config/store';

export const PasswordResetInit = () => {
  const dispatch = useAppDispatch();

  useEffect(
    () => () => {
      dispatch(reset());
    },
    [],
  );

  const handleValidSubmit = ({ email }) => {
    dispatch(handlePasswordResetInit(email));
  };

  const successMessage = useAppSelector(state => state.passwordReset.successMessage);

  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage);
    }
  }, [successMessage]);

  return (
    <div className="page account-page">
      <h1>Reset your password</h1>
      <p className="mb-4">Enter the email address you signed up with. We&apos;ll send you a link to choose a new password.</p>
      <div className="sheet sheet-pad">
        <ValidatedForm onSubmit={handleValidSubmit}>
          <ValidatedField
            name="email"
            label="Email"
            type="email"
            validate={{
              required: { value: true, message: 'Enter your email.' },
              minLength: { value: 5, message: 'Enter a full email address.' },
              maxLength: { value: 254, message: 'Your email cannot be longer than 254 characters.' },
              validate: v => isEmail(v) || 'Enter an email like name@company.com.',
            }}
            data-cy="emailResetPassword"
          />
          <Button color="primary" type="submit" data-cy="submit">
            Send reset link
          </Button>
        </ValidatedForm>
      </div>
      <p className="mt-4">
        <Link to="/login">Back to sign in</Link>
      </p>
    </div>
  );
};

export default PasswordResetInit;
