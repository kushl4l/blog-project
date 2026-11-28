import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";

/**
 * Clean protected route placeholder for routes scheduled in Milestones 2-4
 * so navigation links stay navigable and testable during Milestone 1.
 */
export default function MilestonePlaceholderPage({ title, milestone, description }) {
  return (
    <PageContainer narrow className="animate-editorial-in">
      <EmptyState
        title={title}
        description={`${milestone}: ${description}`}
        icon={
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
        }
        action={
          <Link to="/">
            <Button variant="secondary">Back to Workspace</Button>
          </Link>
        }
      />
    </PageContainer>
  );
}
