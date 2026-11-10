import type { Check } from "./Check.ts";
import { directoryNamedAfterFile } from "./directoryNamedAfterFile.ts";
import { importCycles } from "./importCycles.ts";
import { internalFiles } from "./internalFiles.ts";
import { layers } from "./layers.ts";
import { privateFiles } from "./privateFiles.ts";
import { sharedFirstWord } from "./sharedFirstWord.ts";
import { topicCycles } from "./topicCycles.ts";
import { topicDirectoryNames } from "./topicDirectoryNames.ts";
import { topicNamedAfterExport } from "./topicNamedAfterExport.ts";
import { utilsTopicWords } from "./utilsTopicWords.ts";

export default [
	importCycles,
	topicCycles,
	layers,
	privateFiles,
	internalFiles,
	topicDirectoryNames,
	sharedFirstWord,
	topicNamedAfterExport,
	directoryNamedAfterFile,
	utilsTopicWords,
] satisfies Check[];
