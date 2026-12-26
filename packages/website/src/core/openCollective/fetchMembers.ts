import { once } from "lodash-es";
import { OPEN_COLLECTIVE_SLUG } from "../../config/credits";

export enum OpenCollectiveAccountType {
  User = "USER",
  Organization = "ORGANIZATION",
  Collective = "COLLECTIVE",
  Fund = "FUND",
  Event = "EVENT",
  Project = "PROJECT",
}

export enum OpenCollectiveRole {
  Admin = "ADMIN",
  Member = "MEMBER",
  Accountant = "ACCOUNTANT",
  Host = "HOST",
  Backer = "BACKER",
  Contributor = "CONTRIBUTOR",
  Attendee = "ATTENDEE",
  Follower = "FOLLOWER",
}

export interface OpenCollectiveMember {
  MemberId: number;
  createdAt: string;
  type: OpenCollectiveAccountType;
  role: OpenCollectiveRole;
  tier?: string;
  isActive: boolean;
  totalAmountDonated: number;
  currency?: string;
  lastTransactionAt: string | null;
  lastTransactionAmount: number;
  profile: string;
  name: string;
  company: string | null;
  description: string | null;
  image: string | null;
  email?: string | null;
  newsletterOptIn?: boolean | null;
  twitter: string | null;
  github: string | null;
  website: string | null;
}

export const fetchMembers = once(async () => {
  const response = await fetch(
    `https://opencollective.com/${OPEN_COLLECTIVE_SLUG}/members/all.json`,
  );

  if (!response.ok) {
    throw new Error(`Open Collective responded with ${response.status}`);
  }

  return (await response.json()) as OpenCollectiveMember[];
});
