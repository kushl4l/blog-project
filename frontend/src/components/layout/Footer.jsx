import PageContainer from "./PageContainer";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-paper py-8">
      <PageContainer className="flex flex-col items-start justify-between gap-3 text-xs text-ink-faint sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <span className="font-serif text-base font-semibold text-ink">Folio</span>
          <span>— Thoughtful writing, cleanly presented.</span>
        </div>
        <p>Cookie-authenticated React + Express publishing platform</p>
      </PageContainer>
    </footer>
  );
}
