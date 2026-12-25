import React, { useState, useEffect } from 'react';
import { ValidatedField, ValidatedForm } from 'react-jhipster';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getSession } from 'app/shared/reducers/authentication';
import PasswordStrengthBar from 'app/shared/layout/password/password-strength-bar';
import { savePassword, reset } from './password.reducer';

export const PasswordPage = () => {
  const [password, setPassword] = useState('');
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(reset());
    dispatch(getSession());
    return () => {
      dispatch(reset());
    };
  }, []);

  const handleValidSubmit = ({ currentPassword, newPassword }) => {
    dispatch(savePassword({ currentPassword, newPassword }));
  };

  const updatePassword = event => setPassword(event.target.value);

  const successMessage = useAppSelector(state => state.password.successMessage);
  const errorMessage = useAppSelector(state => state.password.errorMessage);

  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage);
    } else if (errorMessage) {
      toast.error(errorMessage);
    }
    dispatch(reset());
  }, [successMessage, errorMessage]);

  return (
    <div className="page account-page">
      <h1 id="password-title" className="mb-4">
        Change your password
      </h1>
      <div className="sheet sheet-pad">
        <ValidatedForm id="password-form" onSubmit={handleValidSubmit}>
          <ValidatedField
            name="currentPassword"
            label="Current password"
            type="password"
            validate={{
              required: { value: true, message: 'Enter your password.' },
            }}
            data-cy="currentPassword"
          />
          <ValidatedField
            name="newPassword"
            label="New password"
            type="password"
            validate={{
              required: { value: true, message: 'Enter your password.' },
              minLength: { value: 4, message: 'Use at least 4 characters.' },
              maxLength: { value: 50, message: 'Your password cannot be longer than 50 characters.' },
            }}
            onChange={updatePassword}
            data-cy="newPassword"
          />
          <PasswordStrengthBar password={password} />
          <ValidatedField
            name="confirmPassword"
            label="Repeat new password"
            type="password"
            validate={{
              required: { value: true, message: 'Repeat your new password.' },
              minLength: { value: 4, message: 'Use at least 4 characters.' },
              maxLength: { value: 50, message: 'Your confirmation password cannot be longer than 50 characters.' },
              validate: v => v === password || 'The passwords don’t match.',
            }}
            data-cy="confirmPassword"
          />
          <Button color="primary" type="submit" data-cy="submit">
            Change password
          </Button>
        </ValidatedForm>
      </div>
    </div>
  );
};

export default PasswordPage;
