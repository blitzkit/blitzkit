import { ArchiveProvider } from "../abstractions/archiveProvider";
import { WOTB_IOS_ARCHIVE } from "../config/wotbClients";

export const wotbIos = new ArchiveProvider(WOTB_IOS_ARCHIVE, ".ipa");
