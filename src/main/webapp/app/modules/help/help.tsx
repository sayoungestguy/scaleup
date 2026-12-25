import React from 'react';
import { Link } from 'react-router-dom';

const Help = () => (
  <div className="page page-narrow help">
    <h1>How ScaleUp works</h1>
    <p className="lead">ScaleUp helps you learn from the people you work with. Find a colleague, ask for a session, then meet.</p>

    <h2>Get found</h2>
    <p>
      Open your profile from the menu at the top right. Under <strong>Can teach</strong>, add skills you could help a colleague with. Under{' '}
      <strong>Wants to learn</strong>, add what you&apos;re interested in. Everyone at your company can see both lists.
    </p>

    <h2>Ask for a session</h2>
    <p>
      Go to <Link to="/find">Find</Link> and type a skill. Choose <strong>Request session</strong> next to a colleague, suggest a time, and
      send it. Check <Link to="/sessions">Sessions</Link> for their reply.
    </p>

    <h2>Answer an invitation</h2>
    <p>
      Invitations appear on your Home page. Choose <strong>Accept</strong> or <strong>Decline</strong>. You can change your answer until the
      session ends. If the time doesn&apos;t suit you, message the host.
    </p>

    <h2>Offer a group session</h2>
    <p>
      Choose <strong>New session</strong> on the Sessions page and invite as many colleagues as you like. Others can find the session and
      ask you to add them.
    </p>

    <h2>Cancel or change a session</h2>
    <p>
      If you host it, open the session to change its details or cancel it. ScaleUp doesn&apos;t send notifications yet, so message the
      people you invited.
    </p>
  </div>
);

export default Help;
