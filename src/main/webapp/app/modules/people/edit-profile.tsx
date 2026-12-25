import React from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { useDirectory } from 'app/shared/data/use-directory';
import { LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import ProfileForm from './profile-form';

export const EditProfile = () => {
  const { id } = useParams<'id'>();
  const navigate = useNavigate();
  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [AUTHORITIES.ADMIN]));
  const { ready, failed, me, peopleById, reload } = useDirectory();
  const person = peopleById.get(Number(id));

  if (failed || !ready) {
    return (
      <div className="page page-narrow">{failed ? <LoadFailed what="this profile" onRetry={reload} /> : <LoadingRows rows={4} />}</div>
    );
  }
  if (!person || (person.id !== me?.id && !isAdmin)) {
    return <Navigate to={`/people/${id}`} replace />;
  }

  return (
    <div className="page page-narrow">
      <h1 className="mb-4">{person.id === me?.id ? 'Edit your profile' : `Edit ${person.name}'s profile`}</h1>
      <ProfileForm
        profile={person.profile}
        submitLabel="Save profile"
        onSaved={async () => {
          await reload();
          toast.success('Profile saved.');
          navigate(`/people/${id}`, { replace: true });
        }}
        secondary={
          <Link className="btn btn-quiet" to={`/people/${id}`}>
            Discard
          </Link>
        }
      />
    </div>
  );
};

export default EditProfile;
