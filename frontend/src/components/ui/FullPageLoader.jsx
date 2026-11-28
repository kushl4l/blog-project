/**
 * Minimal editorial loader displayed while AuthContext resolves `GET /user/me`.
 */
export default function FullPageLoader({ message = "Verifying your session..." }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <div className="flex items-center gap-2 font-serif text-3xl font-medium tracking-tight text-ink">
        <span>Folio</span>
        <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
      </div>
      <div className="mt-5 flex items-center gap-2.5 text-sm text-ink-muted">
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-hairline-strong border-t-accent"
        />
        <span>{message}</span>
      </div>
    </div>
  );
}
