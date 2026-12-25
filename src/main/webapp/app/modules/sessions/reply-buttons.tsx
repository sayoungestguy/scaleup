import React, { useState } from 'react';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';

import { explain, replyToInvite } from 'app/shared/data/actions';
import { inviteFor, Reply, replyOf, Session } from 'app/shared/data/sessions';

interface IReplyButtonsProps {
  session: Session;
  profileId: number;
  codes: Record<string, number>;
  onReplied: () => Promise<unknown>;
}

export const ReplyButtons = ({ session, profileId, codes, onReplied }: IReplyButtonsProps) => {
  const [busy, setBusy] = useState(false);
  const invite = inviteFor(session, profileId);
  const current = replyOf(invite, codes);

  const reply = async (answer: Reply) => {
    setBusy(true);
    try {
      await replyToInvite(codes, invite, answer);
      toast.success(answer === 'accepted' ? `You're going to ${session.title}.` : `You declined ${session.title}.`);
      await onReplied();
    } catch (error) {
      toast.error(explain(error, "Your reply wasn't saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {current !== 'accepted' && (
        <Button color="primary" disabled={busy} onClick={() => void reply('accepted')} aria-label={`Accept ${session.title}`}>
          Accept
        </Button>
      )}
      {current !== 'declined' && (
        <Button
          color=""
          className="btn-quiet"
          disabled={busy}
          onClick={() => void reply('declined')}
          aria-label={`Decline ${session.title}`}
        >
          Decline
        </Button>
      )}
    </>
  );
};

export default ReplyButtons;
