/**
 * Derives all name formats needed during project generation from a single input.
 *
 * Mirrors netrock's `init.sh`: the PascalCase name replaces `MyProject`, its
 * lowercase form replaces `myproject`, and the slug (kebab-case) fills the
 * `{INIT_PROJECT_SLUG}` placeholder.
 */
export interface ProjectNames {
	/** PascalCase for C# namespaces and project names: `MyApp` */
	pascalCase: string;

	/** kebab-case slug for Docker volumes, buckets and database names: `my-app` */
	kebabCase: string;

	/** camelCase for JS identifiers: `myApp` */
	camelCase: string;

	/** lowercase replacement for `myproject`: `myapp` */
	lowercase: string;
}

/** Longest project name netrock's init accepts. */
export const MAX_PROJECT_NAME_LENGTH = 32;

/** Names that would collide with framework types once used as the root namespace. */
export const RESERVED_PROJECT_NAMES = ['Program', 'Result', 'Task', 'Guid', 'Options', 'Serilog'];

const PASCAL_RE = /^[A-Z][A-Za-z0-9]*$/;

/**
 * Parses an input string into constituent words by splitting on common
 * delimiters (hyphens, dots, underscores, spaces) and camelCase boundaries.
 */
function toWords(input: string): string[] {
	return input
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.split(/[-._\s]+/)
		.filter((w) => w.length > 0)
		.map((w) => w.toLowerCase());
}

/** Capitalizes the first letter of a string. */
function capitalize(word: string): string {
	return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Converts any accepted input to the PascalCase project name. PascalCase input is kept as typed. */
function toPascalCase(input: string): string {
	if (PASCAL_RE.test(input)) return input;
	return toWords(input).map(capitalize).join('');
}

/**
 * Derives the slug the way netrock's init does: a hyphen between a lowercase
 * letter and the uppercase letter after it, then everything lowercased.
 */
function toSlug(pascalCase: string): string {
	return pascalCase.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * Derives all project name formats from a user-provided project name.
 *
 * @param input - The project name in any format (e.g. "my-app", "MyApp", "my app")
 * @returns All derived name formats
 */
export function deriveNames(input: string): ProjectNames {
	const trimmed = input.trim();
	if (toWords(trimmed).length === 0) {
		throw new Error('Project name cannot be empty');
	}

	const pascalCase = toPascalCase(trimmed);

	return {
		pascalCase,
		kebabCase: toSlug(pascalCase),
		camelCase: pascalCase.charAt(0).toLowerCase() + pascalCase.slice(1),
		lowercase: pascalCase.toLowerCase()
	};
}

/**
 * Validates a project name against the same rules as netrock's init.
 *
 * @returns An error message, or `null` when the name is valid
 */
export function validateProjectName(input: string): string | null {
	const trimmed = input.trim();
	if (trimmed.length === 0) return 'Project name cannot be empty';
	if (!/^[A-Za-z][A-Za-z0-9 ._-]*$/.test(trimmed)) {
		return 'Use letters, digits, spaces, dots, hyphens or underscores, starting with a letter';
	}

	const pascalCase = toPascalCase(trimmed);
	if (!PASCAL_RE.test(pascalCase)) return 'Project name must start with a letter';
	if (pascalCase.length > MAX_PROJECT_NAME_LENGTH) {
		return `Project name must be at most ${MAX_PROJECT_NAME_LENGTH} characters`;
	}
	if (RESERVED_PROJECT_NAMES.includes(pascalCase)) {
		return `${pascalCase} collides with a .NET type name; pick another name`;
	}
	if (pascalCase.toLowerCase() === 'myproject') {
		return 'MyProject is the template placeholder; pick another name';
	}
	return null;
}

/**
 * Replaces the template placeholder namespace with the project name, exactly
 * like netrock's init: `myproject` becomes the lowercase name first, then
 * `MyProject` the PascalCase name. That order never re-matches text written
 * by the first pass, even when the name itself contains `myproject`.
 *
 * @param content - The template file content
 * @param names - The derived project name formats
 * @returns Content with all placeholders replaced
 */
export function substituteNamespace(content: string, names: ProjectNames): string {
	return content.replaceAll('myproject', names.lowercase).replaceAll('MyProject', names.pascalCase);
}

/**
 * Replaces the placeholder namespace in a file path.
 *
 * @param filePath - The template file path
 * @param names - The derived project name formats
 * @returns Path with placeholders replaced
 */
export function substitutePathNamespace(filePath: string, names: ProjectNames): string {
	return filePath
		.replaceAll('myproject', names.lowercase)
		.replaceAll('MyProject', names.pascalCase);
}
