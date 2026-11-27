import { exportNamesFile, noReExport, topicFileName } from "../../conventions/checks.ts";

export const libraryChecks = [noReExport, topicFileName, exportNamesFile];
