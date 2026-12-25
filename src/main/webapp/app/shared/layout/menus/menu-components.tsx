import React from 'react';
import { DropdownMenu, DropdownToggle, UncontrolledDropdown } from 'reactstrap';

interface INavDropdownProps {
  id: string;
  label: React.ReactNode;
  'data-cy'?: string;
  children: React.ReactNode;
}

export const NavDropdown = ({ id, label, children, ...rest }: INavDropdownProps) => (
  <UncontrolledDropdown id={id} data-cy={rest['data-cy']}>
    <DropdownToggle tag="button" type="button" caret className="nav-link btn d-flex align-items-center">
      {label}
    </DropdownToggle>
    <DropdownMenu end>{children}</DropdownMenu>
  </UncontrolledDropdown>
);
