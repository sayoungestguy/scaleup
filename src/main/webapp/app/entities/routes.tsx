import React from 'react';
import { Navigate, Route } from 'react-router-dom';

import ErrorBoundaryRoutes from 'app/shared/error/error-boundary-routes';
import AdminPage from 'app/shared/layout/admin-page';
import PageNotFound from 'app/shared/error/page-not-found';
import Find from 'app/modules/find/find';
import Messages from 'app/modules/messages/messages';
import EditProfile from 'app/modules/people/edit-profile';
import PersonPage from 'app/modules/people/person-page';
import SessionForm from 'app/modules/sessions/session-form';
import SessionPage from 'app/modules/sessions/session-page';
import Sessions from 'app/modules/sessions/sessions';
import Welcome from 'app/modules/welcome/welcome';

import PrivateRoute from 'app/shared/auth/private-route';
import { AUTHORITIES } from 'app/config/constants';
import CodeTables from './code-tables';
import UserProfile from './user-profile';
import Skill from './skill';
import UserSkill from './user-skill';
/* jhipster-needle-add-route-import - JHipster will add routes here */

export default () => (
  <ErrorBoundaryRoutes>
    <Route path="welcome" element={<Welcome />} />
    <Route path="find" element={<Find />} />
    <Route path="people/:id" element={<PersonPage />} />
    <Route path="people/:id/edit" element={<EditProfile />} />
    <Route path="sessions" element={<Sessions />} />
    <Route path="sessions/new" element={<SessionForm />} />
    <Route path="sessions/:id" element={<SessionPage />} />
    <Route path="sessions/:id/edit" element={<SessionForm />} />
    <Route path="messages" element={<Messages />} />
    <Route path="messages/:id" element={<Messages />} />

    {/* Addresses from before the redesign, which people may have bookmarked */}
    <Route path="search/*" element={<Navigate to="/find" replace />} />
    <Route path="activity/*" element={<Navigate to="/sessions" replace />} />
    <Route path="activity-invite/*" element={<Navigate to="/sessions?view=invitations" replace />} />
    <Route path="message/*" element={<Navigate to="/messages" replace />} />

    <Route element={<AdminPage />}>
      <Route
        path="code-tables/*"
        element={
          <PrivateRoute hasAnyAuthorities={[AUTHORITIES.ADMIN]}>
            <CodeTables />
          </PrivateRoute>
        }
      />
      <Route path="user-profile/*" element={<UserProfile />} />
      <Route path="skill/*" element={<Skill />} />
      <Route path="user-skill/*" element={<UserSkill />} />
      {/* jhipster-needle-add-route-path - JHipster will add routes here */}
    </Route>
    <Route path="*" element={<PageNotFound />} />
  </ErrorBoundaryRoutes>
);
