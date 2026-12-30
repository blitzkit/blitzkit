import { Client } from "@crowdin/crowdin-api-client";
import { assertSecret } from "@blitzkit/core";
import { once } from "lodash-es";
import {
  CROWDIN_PROJECT_ID,
  CROWDIN_REPORT_POLL_INTERVAL,
} from "../../config/credits";

export interface CrowdinTopMember {
  user: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl: string;
    joined: string;
  };
  languages: { id: string; name: string }[];
  translated: number;
  target: number;
  approved: number;
  voted: number;
  positiveVotes: number;
  negativeVotes: number;
  winning: number;
}

export interface CrowdinTopMembersReport {
  name: string;
  url: string;
  unit: string;
  dateRange: { from: string; to: string };
  language: string;
  data: CrowdinTopMember[];
}

export const fetchTopMembers = once(async () => {
  const token = assertSecret(import.meta.env.CROWDIN_TOKEN);
  const { reportsApi } = new Client({ token });

  let report = await reportsApi.generateReport(CROWDIN_PROJECT_ID, {
    name: "top-members",
    schema: { unit: "words", format: "json" },
  });

  while (report.data.status !== "finished") {
    switch (report.data.status) {
      case "failed":
      case "canceled":
        throw new Error(`Crowdin report ${report.data.status}`);
    }

    await Bun.sleep(CROWDIN_REPORT_POLL_INTERVAL);

    report = await reportsApi.checkReportStatus(
      CROWDIN_PROJECT_ID,
      report.data.identifier,
    );
  }

  const link = await reportsApi.downloadReport(
    CROWDIN_PROJECT_ID,
    report.data.identifier,
  );
  const response = await fetch(link.data.url);

  if (!response.ok) {
    throw new Error(
      `Crowdin report download responded with ${response.status}`,
    );
  }

  return (await response.json()) as CrowdinTopMembersReport;
});
