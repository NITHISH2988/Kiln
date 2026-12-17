import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <main className="not-found-page">
      <div className="not-found-artwork">
        <picture>
          <source media="(max-width: 650px)" srcSet="/images/esper-404-mobile.jpeg" />
          <img
            src="/images/esper-404-desktop.jpeg"
            alt="404 — Page not found. The page may have moved, been deleted, or may not exist."
            width="1600"
            height="900"
          />
        </picture>
        <Link className="not-found-home-link" to="/" aria-label="Go back home">
          <span className="sr-only">Go back home</span>
        </Link>
      </div>
    </main>
  );
}
