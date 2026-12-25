import React from 'react';
import { Link } from 'react-router-dom';

import { useAppSelector } from 'app/config/store';
import MenuItem from 'app/shared/layout/menus/menu-item';
import Avatar from 'app/shared/ui/avatar';
import { NavDropdown } from './menu-components';

export const AccountMenu = ({ isAuthenticated = false }) => {
  const account = useAppSelector(state => state.authentication.account);
  const nickname: string = useAppSelector(state => state.directory?.profiles.find(profile => profile.id === account?.id)?.nickname);

  if (!isAuthenticated) {
    return (
      <div id="account-menu" data-cy="accountMenu" className="d-flex gap-2">
        <Link id="login-item" className="nav-link btn" to="/login" data-cy="login">
          Sign in
        </Link>
        <Link className="nav-link btn" to="/account/register" data-cy="register">
          Create account
        </Link>
      </div>
    );
  }

  const name = nickname || account?.login || 'Account';
  return (
    <NavDropdown
      id="account-menu"
      data-cy="accountMenu"
      label={
        <>
          <Avatar id={account?.id} name={name} size="2.125rem" />
          <span className="account-name">{name}</span>
          <span className="visually-hidden">account menu</span>
        </>
      }
    >
      <MenuItem to={`/people/${account?.id}`} data-cy="profile">
        My profile
      </MenuItem>
      <MenuItem to="/account/password" data-cy="passwordItem">
        Change password
      </MenuItem>
      <MenuItem to="/help">Help</MenuItem>
      <MenuItem to="/logout" data-cy="logout">
        Sign out
      </MenuItem>
    </NavDropdown>
  );
};
