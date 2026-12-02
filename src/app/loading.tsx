import { PageLoadingState } from "@/components/ui/Feedback";

/** Shown while any page loads during navigation, until the page's own content arrives. */
export default function Loading() {
  return <PageLoadingState />;
}
