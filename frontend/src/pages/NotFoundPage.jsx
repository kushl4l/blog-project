import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <PageContainer narrow className="text-center animate-editorial-in">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">404</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
          This page could not be found.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          The essay or route you requested does not exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to="/">
            <Button>Return to Folio</Button>
          </Link>
        </div>
      </PageContainer>
    </div>
  );
}
