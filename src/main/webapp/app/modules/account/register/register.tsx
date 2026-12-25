import React, { useState, useEffect } from 'react';
import { ValidatedField, ValidatedForm, isEmail } from 'react-jhipster';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom'; // Import useNavigate

import PasswordStrengthBar from 'app/shared/layout/password/password-strength-bar';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import { handleRegister, reset } from './register.reducer';

export const RegisterPage = () => {
  const [password, setPassword] = useState('');
  const dispatch = useAppDispatch();
  const navigate = useNavigate(); // Initialize useNavigate

  useEffect(
    () => () => {
      dispatch(reset());
    },
    [],
  );

  const handleValidSubmit = ({ username, email, firstPassword }) => {
    dispatch(handleRegister({ login: username, email, password: firstPassword, langKey: 'en' }));
  };

  const updatePassword = event => setPassword(event.target.value);

  const successMessage = useAppSelector(state => state.register.successMessage);

  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage);
      navigate('/login'); // Redirect to login after showing the toast
    }
  }, [successMessage, navigate]); // Add navigate to dependency array

  return (
    <div className="page account-page">
      <h1 id="register-title" data-cy="registerTitle" className="mb-4">
        Create your account
      </h1>
      <div className="sheet sheet-pad">
        <ValidatedForm id="register-form" onSubmit={handleValidSubmit}>
          <ValidatedField
            name="username"
            label="Username"
            validate={{
              required: { value: true, message: 'Choose a username.' },
              pattern: {
                value: /^[a-zA-Z0-9!$&*+=?^_`{|}~.-]+@[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)*$|^[_.@A-Za-z0-9-]+$/,
                message: 'Use only letters, numbers, dots, dashes and underscores, or an email address.',
              },
              minLength: { value: 1, message: 'Your username is required to be at least 1 character.' },
              maxLength: { value: 50, message: 'Your username cannot be longer than 50 characters.' },
            }}
            data-cy="username"
          />
          <ValidatedField
            name="email"
            label="Email"
            type="email"
            validate={{
              required: { value: true, message: 'Enter your work email.' },
              minLength: { value: 5, message: 'Enter a full email address.' },
              maxLength: { value: 254, message: 'Your email cannot be longer than 254 characters.' },
              validate: v => isEmail(v) || 'Enter an email like name@company.com.',
            }}
            data-cy="email"
          />
          <ValidatedField
            name="firstPassword"
            label="Password"
            type="password"
            onChange={updatePassword}
            validate={{
              required: { value: true, message: 'Choose a password.' },
              minLength: { value: 4, message: 'Use at least 4 characters.' },
              maxLength: { value: 50, message: 'Your password cannot be longer than 50 characters.' },
            }}
            data-cy="firstPassword"
          />
          <PasswordStrengthBar password={password} />
          <ValidatedField
            name="secondPassword"
            label="Repeat password"
            type="password"
            validate={{
              required: { value: true, message: 'Repeat your password.' },
              minLength: { value: 4, message: 'Use at least 4 characters.' },
              maxLength: { value: 50, message: 'Your confirmation password cannot be longer than 50 characters.' },
              validate: v => v === password || 'The passwords don’t match.',
            }}
            data-cy="secondPassword"
          />
          <Button id="register-submit" color="primary" type="submit" data-cy="submit">
            Create account
          </Button>
        </ValidatedForm>
      </div>
      <p className="mt-4">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
};

export default RegisterPage;
