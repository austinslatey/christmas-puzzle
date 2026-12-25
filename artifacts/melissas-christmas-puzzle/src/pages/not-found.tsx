export default function NotFound() {
  return (
    <main className="landing-screen">
      <div className="landing-shell">
        <p className="landing-kicker">A little detour</p>
        <h1>This page wandered off</h1>
        <p className="landing-lead">The puzzle is waiting back at the Christmas greeting.</p>
        <a className="landing-continue" href={import.meta.env.BASE_URL}>
          Back to the gift
        </a>
      </div>
    </main>
  );
}
