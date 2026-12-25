import React, { useState, useEffect } from 'react';
import { Button } from 'reactstrap';
import { ValidatedField, ValidatedForm } from 'react-jhipster';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { handlePasswordResetFinish, reset } from '../password-reset.reducer';
import PasswordStrengthBar from 'app/shared/layout/password/password-strength-bar';
import { useAppDispatch, useAppSelector } from 'app/config/store';

export const PasswordResetFinishPage = () => {
  const dispatch = useAppDispatch();

  const [searchParams] = useSearchParams();
  const key = searchParams.get('key');

  const [password, setPassword] = useState('');

  useEffect(
    () => () => {
      dispatch(reset());
    },
    [],
  );

  const handleValidSubmit = ({ newPassword }) => dispatch(handlePasswordResetFinish({ key, newPassword }));

  const updatePassword = event => setPassword(event.target.value);

  const getResetForm = () => {
    return (
      <ValidatedForm onSubmit={handleValidSubmit}>
        <ValidatedField
          name="newPassword"
          label="New password"
          type="password"
          validate={{
            required: { value: true, message: 'Choose a password.' },
            minLength: { value: 4, message: 'Use at least 4 characters.' },
            maxLength: { value: 50, message: 'Your password cannot be longer than 50 characters.' },
          }}
          onChange={updatePassword}
          data-cy="resetPassword"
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
          data-cy="confirmResetPassword"
        />
        <Button color="primary" type="submit" data-cy="submit">
          Save new password
        </Button>
      </ValidatedForm>
    );
  };

  const successMessage = useAppSelector(state => state.passwordReset.successMessage);

  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage);
    }
  }, [successMessage]);

  return (
    <div className="page account-page">
      <h1 className="mb-4">Choose a new password</h1>
      {key ? (
        <div className="sheet sheet-pad">{getResetForm()}</div>
      ) : (
        <p>
          This link is incomplete. <Link to="/account/reset/request">Ask for a new one</Link>.
        </p>
      )}
    </div>
  );
};

export default PasswordResetFinishPage;
