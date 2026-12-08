"use client";

const styles = `
  :root {
    color-scheme: light dark;
    --page: #eeede8;
    --ink: #242521;
    --rule: #b9b7ad;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --page: #17191c;
      --ink: #ece9e2;
      --rule: #373b40;
    }
  }
  body {
    margin: 0;
    padding: 3rem;
    background: var(--page);
    color: var(--ink);
    font-family: Arial, Helvetica, sans-serif;
  }
  button {
    padding: .5rem .9rem;
    border: 1px solid var(--rule);
    border-radius: 2px;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
`;

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <head>
        <style>{styles}</style>
      </head>
      <body>
        <main>
          <h1>Something went wrong.</h1>
          <p>This page could not load. Please try again.</p>
          <button type="button" onClick={() => reset()}>Try again</button>
        </main>
      </body>
    </html>
  );
}
