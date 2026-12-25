import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from 'reactstrap';

import { useAppSelector } from 'app/config/store';
import ProfileForm from 'app/modules/people/profile-form';
import SkillEditor from 'app/modules/people/skill-editor';
import { useDirectory } from 'app/shared/data/use-directory';
import { LoadFailed, LoadingRows } from 'app/shared/ui/feedback';

const STEPS = [
  { title: 'About you', text: 'This is what colleagues see when they find you.' },
  {
    title: 'What can you help with?',
    text: 'Add skills you could teach a colleague. You don’t need to be an expert, and you can skip this for now.',
  },
  { title: 'What do you want to learn?', text: 'We’ll show you colleagues who teach these skills. You can change the list at any time.' },
];

export const Welcome = () => {
  const navigate = useNavigate();
  const account = useAppSelector(state => state.authentication.account);
  const { ready, failed, me, reload } = useDirectory();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step > 0) {
      heading.current?.focus();
    }
  }, [step]);

  if (failed || !ready) {
    return <div className="page page-narrow">{failed ? <LoadFailed what="setup" onRetry={reload} /> : <LoadingRows rows={4} />}</div>;
  }

  const suggestedName = [account.firstName, account.lastName].filter(Boolean).join(' ');

  return (
    <div className="page page-narrow">
      <p className="muted mb-1">
        Set up your profile: step {step + 1} of {STEPS.length}
      </p>
      <progress className="steps" max={STEPS.length} value={step + 1} aria-hidden="true" />
      <h1 ref={heading} tabIndex={-1}>
        {STEPS[step].title}
      </h1>
      <p className="mb-4">{STEPS[step].text}</p>

      {step === 0 && (
        <ProfileForm
          profile={me?.profile ?? { nickname: suggestedName, user: { id: account.id, login: account.login } }}
          submitLabel="Save and continue"
          onSaved={async () => {
            await reload();
            setStep(1);
          }}
        />
      )}
      {step > 0 && me && (
        <>
          <div className="sheet">
            <SkillEditor key={step} person={me} type={step === 1 ? 'teach' : 'learn'} />
          </div>
          <div className="form-actions">
            {step === 1 ? (
              <Button color="primary" onClick={() => setStep(2)}>
                {me.teaches.length > 0 ? 'Continue' : 'Skip for now'}
              </Button>
            ) : (
              <Button color="primary" onClick={() => navigate('/')}>
                {me.learns.length > 0 ? 'See who can help' : 'Finish without a list'}
              </Button>
            )}
            <Button color="" className="btn-quiet" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          </div>
        </>
      )}
      {step > 0 && !me && (
        <p>
          We couldn&apos;t find your new profile. <Link to="/">Go to Home</Link> and try again.
        </p>
      )}
    </div>
  );
};

export default Welcome;
