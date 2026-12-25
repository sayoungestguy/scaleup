import React from 'react';

import MenuItem from 'app/shared/layout/menus/menu-item';
import { NavDropdown } from './menu-components';

export const AdminMenu = () => (
  <NavDropdown label="Admin" id="admin-menu" data-cy="adminMenu">
    <MenuItem to="/admin/user-management">Accounts</MenuItem>
    <MenuItem to="/user-profile">Profiles</MenuItem>
    <MenuItem to="/skill">Skills</MenuItem>
    <MenuItem to="/user-skill">Who teaches and learns what</MenuItem>
    <MenuItem to="/sessions?view=all">All sessions</MenuItem>
    {/* jhipster-needle-add-element-to-admin-menu - JHipster will add entities to the admin menu here */}
  </NavDropdown>
);

export default AdminMenu;
