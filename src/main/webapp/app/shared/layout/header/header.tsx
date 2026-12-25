import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import LoadingBar from 'react-redux-loading-bar';

import { AdminMenu, AccountMenu } from '../menus';

export interface IHeaderProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  ribbonEnv: string;
  isInProduction: boolean;
  isOpenAPIEnabled: boolean;
}

const PLACES = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/find', label: 'Find', icon: 'search' },
  { to: '/sessions', label: 'Sessions', icon: 'calendar' },
  { to: '/messages', label: 'Messages', icon: 'envelope' },
] as const;

const Header = ({ isAuthenticated, isAdmin, isInProduction }: IHeaderProps) => (
  <header id="app-header">
    <LoadingBar className="loading-bar" />
    <div className="app-navbar" data-cy="navbar">
      <Link to="/" className="wordmark" aria-label="ScaleUp home">
        <span>Scale</span>Up
      </Link>
      {isInProduction === false && <span className="ribbon dev">Development</span>}
      {isAuthenticated && (
        <nav aria-label="Main">
          <ul className="primary-nav" id="entity-menu" data-cy="entity">
            {PLACES.map(({ to, label, icon }) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'}>
                  <FontAwesomeIcon icon={icon} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="header-end">
        {isAuthenticated && isAdmin && <AdminMenu />}
        <AccountMenu isAuthenticated={isAuthenticated} />
      </div>
    </div>
  </header>
);

export default Header;
