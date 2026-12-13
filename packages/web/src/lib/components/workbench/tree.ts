/** A folder of the generated project's file tree. */
export interface TreeFolder {
	name: string;
	/** Path from the project root, without a trailing slash; '' for the root. */
	path: string;
	folders: TreeFolder[];
	files: { name: string; path: string }[];
	/** Files in this folder and every subfolder. */
	count: number;
}

/**
 * Builds a folder tree from sorted file paths. Folders come before files,
 * both in name order.
 */
export function buildTree(paths: readonly string[]): { root: TreeFolder; folderCount: number } {
	const root: TreeFolder = { name: '', path: '', folders: [], files: [], count: 0 };
	const byPath = new Map<string, TreeFolder>([['', root]]);
	for (const path of paths) {
		const parts = path.split('/');
		let folder = root;
		folder.count++;
		for (let i = 0; i < parts.length - 1; i++) {
			const folderPath = parts.slice(0, i + 1).join('/');
			let next = byPath.get(folderPath);
			if (!next) {
				next = { name: parts[i] ?? '', path: folderPath, folders: [], files: [], count: 0 };
				byPath.set(folderPath, next);
				folder.folders.push(next);
			}
			next.count++;
			folder = next;
		}
		folder.files.push({ name: parts.at(-1) ?? path, path });
	}
	const sort = (folder: TreeFolder) => {
		folder.folders.sort((a, b) => a.name.localeCompare(b.name));
		folder.files.sort((a, b) => a.name.localeCompare(b.name));
		folder.folders.forEach(sort);
	};
	sort(root);
	return { root, folderCount: byPath.size - 1 };
}

/** Folders expanded by default: `src`, `src/backend` and the WebApi project. */
export function defaultExpanded(paths: readonly string[]): Set<string> {
	const expanded = new Set(['src', 'src/backend']);
	const webApi = paths
		.map((p) => p.match(/^src\/backend\/([^/]+\.WebApi)\//)?.[1])
		.find((name) => name !== undefined);
	if (webApi) expanded.add(`src/backend/${webApi}`);
	return expanded;
}
