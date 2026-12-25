import React from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Alert, Button } from 'reactstrap';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { login } from 'app/shared/reducers/authentication';
import { describe, Field } from 'app/shared/ui/field';

interface ISignInForm {
  username: string;
  password: string;
  rememberMe: boolean;
}

export const SignIn = () => {
  const dispatch = useAppDispatch();
  const loginError = useAppSelector(state => state.authentication.loginError);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ISignInForm>();

  const submit = ({ username, password, rememberMe }: ISignInForm) => dispatch(login(username, password, rememberMe));

  return (
    <div className="opening">
      <div className="opening-idea">
        <h1>
          Who here can teach me <span className="asked">Terraform</span>?
        </h1>
        <p>See which colleagues can teach a skill, then ask one of them for a session.</p>
      </div>
      <form className="opening-form" id="login-page" noValidate onSubmit={event => void handleSubmit(submit)(event)}>
        <h2 data-cy="loginTitle">Sign in to ScaleUp</h2>
        {loginError && (
          <Alert color="danger" data-cy="loginError">
            That username and password don&apos;t match. Check both and try again.
          </Alert>
        )}
        <Field id="username" label="Username or email" error={errors.username?.message}>
          <input
            {...describe('username', errors.username?.message)}
            {...register('username', { required: 'Enter your username or email.' })}
            autoComplete="username"
            autoCapitalize="none"
            data-cy="username"
          />
        </Field>
        <Field id="password" label="Password" error={errors.password?.message}>
          <input
            {...describe('password', errors.password?.message)}
            {...register('password', { required: 'Enter your password.' })}
            type="password"
            autoComplete="current-password"
            data-cy="password"
          />
        </Field>
        <div className="form-check mb-4">
          <input className="form-check-input" type="checkbox" id="rememberMe" {...register('rememberMe')} />
          <label className="form-check-label" htmlFor="rememberMe">
            Keep me signed in
          </label>
        </div>
        <Button color="primary" type="submit" block data-cy="submit">
          Sign in
        </Button>
        <p className="mt-4 mb-2">
          <Link to="/account/reset/request" data-cy="forgetYourPasswordSelector">
            Forgot your password?
          </Link>
        </p>
        <p className="mb-0">
          New to ScaleUp? <Link to="/account/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
};

export default SignIn;
