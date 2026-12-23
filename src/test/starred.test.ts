import { describe, expect, it } from "vitest";
import { sortStarredJobs } from "@/lib/job-search";
import type { StarredJob } from "@/types";

const makeJob = (
  id: string,
  applyStatus: StarredJob["applyStatus"],
  starredAt: string,
  appliedAt: string | null = null
): StarredJob => ({
  id,
  title: `Role ${id}`,
  company: `Company ${id}`,
  location: "Jakarta",
  source: "LinkedIn",
  jobType: "Full-time",
  postedAt: "2026-12-23",
  postedTs: 1798000000,
  url: `https://example.com/${id}`,
  snippet: "Desc",
  category: "Software & IT",
  starredAt,
  applyStatus,
  appliedAt,
  notes: "",
});

describe("Target Lamar (sortStarredJobs)", () => {
  const sample: StarredJob[] = [
    makeJob("a", "rejected", "2026-12-24T01:00:00Z", "2026-12-24T01:10:00Z"),
    makeJob("b", "todo", "2026-12-24T02:00:00Z"),
    makeJob("c", "applied", "2026-12-24T03:00:00Z", "2026-12-24T03:05:00Z"),
    makeJob("d", "interview", "2026-12-24T04:00:00Z", "2026-12-24T04:05:00Z"),
  ];

  it("mengurutkan Belum Dilamar paling atas pada status_todo_first", () => {
    const res = sortStarredJobs(sample, "status_todo_first");
    expect(res.map((x) => x.applyStatus)).toEqual([
      "todo",
      "applied",
      "interview",
      "rejected",
    ]);
  });

  it("mengurutkan Sudah Dilamar paling atas pada status_applied_first", () => {
    const res = sortStarredJobs(sample, "status_applied_first");
    expect(res.map((x) => x.applyStatus)).toEqual([
      "applied",
      "interview",
      "rejected",
      "todo",
    ]);
  });
});
