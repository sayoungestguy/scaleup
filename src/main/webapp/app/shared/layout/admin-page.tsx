import React from 'react';
import { Outlet } from 'react-router-dom';

/** Frames the generated administration screens. */
const AdminPage = ({ children }: { children?: React.ReactNode }) => <div className="page admin-page">{children ?? <Outlet />}</div>;

export default AdminPage;
