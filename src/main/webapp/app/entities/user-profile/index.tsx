import React from 'react';
import { Navigate, Route, useParams } from 'react-router-dom';

import ErrorBoundaryRoutes from 'app/shared/error/error-boundary-routes';

import UserProfile from './user-profile';
import UserProfileDeleteDialog from './user-profile-delete-dialog';

const ToPerson = ({ edit = false }) => {
  const { id } = useParams<'id'>();
  return <Navigate to={`/people/${id}${edit ? '/edit' : ''}`} replace />;
};

const UserProfileRoutes = () => (
  <ErrorBoundaryRoutes>
    <Route index element={<UserProfile />} />
    <Route path="new" element={<Navigate to="/welcome" replace />} />
    <Route path=":id">
      <Route index element={<ToPerson />} />
      <Route path="edit" element={<ToPerson edit />} />
      <Route path="delete" element={<UserProfileDeleteDialog />} />
    </Route>
  </ErrorBoundaryRoutes>
);

export default UserProfileRoutes;
