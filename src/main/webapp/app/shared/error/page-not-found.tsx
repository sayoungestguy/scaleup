import React from 'react';
import { Link } from 'react-router-dom';

import { Empty } from 'app/shared/ui/feedback';

const PageNotFound = () => (
  <div className="page page-narrow">
    <Empty title="There's no page at this address">
      <p>Check the link, or start from Home.</p>
      <Link to="/">Go to Home</Link>
    </Empty>
  </div>
);

export default PageNotFound;
