import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Button } from 'reactstrap';

import { explain, saveProfile } from 'app/shared/data/actions';
import { IUserProfile } from 'app/shared/model/user-profile.model';
import { describe, Field } from 'app/shared/ui/field';

interface IProfileFormProps {
  /** The stored profile, or just its user when creating one. */
  profile: IUserProfile;
  submitLabel: string;
  onSaved: () => Promise<unknown>;
  secondary?: React.ReactNode;
}

type Values = Pick<IUserProfile, 'nickname' | 'jobRole' | 'aboutMe' | 'socialLinks'>;

const MAX_LENGTH = { value: 255, message: 'Keep this under 255 characters.' };
const ABOUT_HELP = 'What you work on, or how you like to teach.';

export const ProfileForm = ({ profile, submitLabel, onSaved, secondary }: IProfileFormProps) => {
  const [problem, setProblem] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    defaultValues: {
      nickname: profile.nickname ?? '',
      jobRole: profile.jobRole ?? '',
      aboutMe: profile.aboutMe ?? '',
      socialLinks: profile.socialLinks ?? '',
    },
  });

  const save = async (values: Values) => {
    setProblem('');
    try {
      await saveProfile({ ...profile, ...values });
      await onSaved();
    } catch (error) {
      setProblem(explain(error, "Your profile wasn't saved."));
    }
  };

  return (
    <form className="sheet sheet-pad" onSubmit={event => void handleSubmit(save)(event)} noValidate>
      {problem && <Alert color="danger">{problem}</Alert>}
      <Field id="nickname" label="Name" error={errors.nickname?.message}>
        <input
          {...describe('nickname', errors.nickname?.message)}
          {...register('nickname', { required: 'Enter the name colleagues know you by.', maxLength: MAX_LENGTH })}
          type="text"
          autoComplete="name"
          data-cy="nickname"
        />
      </Field>
      <Field id="jobRole" label="Job role" error={errors.jobRole?.message}>
        <input
          {...describe('jobRole', errors.jobRole?.message)}
          {...register('jobRole', { required: 'Enter your job role.', maxLength: MAX_LENGTH })}
          type="text"
          autoComplete="organization-title"
          data-cy="jobRole"
        />
      </Field>
      <Field id="aboutMe" label="About you" optional help={ABOUT_HELP} error={errors.aboutMe?.message}>
        <textarea
          {...describe('aboutMe', errors.aboutMe?.message, ABOUT_HELP)}
          {...register('aboutMe', { maxLength: MAX_LENGTH })}
          rows={3}
          data-cy="aboutMe"
        />
      </Field>
      <Field id="socialLinks" label="Link to your work or profile" optional error={errors.socialLinks?.message}>
        <input
          {...describe('socialLinks', errors.socialLinks?.message)}
          {...register('socialLinks', { maxLength: MAX_LENGTH })}
          type="text"
          inputMode="url"
          autoComplete="url"
          data-cy="socialLinks"
        />
      </Field>
      <div className="form-actions">
        <Button color="primary" type="submit" disabled={isSubmitting} data-cy="entityCreateSaveButton">
          {submitLabel}
        </Button>
        {secondary}
      </div>
    </form>
  );
};

export default ProfileForm;
