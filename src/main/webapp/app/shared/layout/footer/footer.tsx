import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="app-footer">
    <span>&copy; {new Date().getFullYear()} ScaleUp</span>
    <Link to="/help">How ScaleUp works</Link>
  </footer>
);

export default Footer;
