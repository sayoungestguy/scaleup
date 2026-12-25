import React from 'react';
import { DropdownItem } from 'reactstrap';
import { NavLink as Link } from 'react-router-dom';

export interface IMenuItem {
  children: React.ReactNode;
  to: string;
  id?: string;
  'data-cy'?: string;
}

const MenuItem = ({ to, id, children, ...rest }: IMenuItem) => (
  <DropdownItem tag={Link} to={to} id={id} data-cy={rest['data-cy']}>
    {children}
  </DropdownItem>
);

export default MenuItem;
