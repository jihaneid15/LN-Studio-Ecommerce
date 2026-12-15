import React from 'react';

export default function Wordmark({ onClick }) {
  return (
    <a className="logo" dir="ltr" href="#top" aria-label="L&N Studio" onClick={onClick}>
      L<span>&</span>N
    </a>
  );
}
