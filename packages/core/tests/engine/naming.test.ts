import { describe, it, expect } from 'vitest';
import {
	deriveNames,
	validateProjectName,
	substituteNamespace,
	substitutePathNamespace,
	MAX_PROJECT_NAME_LENGTH,
	RESERVED_PROJECT_NAMES
} from '../../src/engine/naming.js';

describe('deriveNames', () => {
	it('converts kebab-case input', () => {
		const names = deriveNames('my-cool-app');
		expect(names.pascalCase).toBe('MyCoolApp');
		expect(names.kebabCase).toBe('my-cool-app');
		expect(names.camelCase).toBe('myCoolApp');
		expect(names.lowercase).toBe('mycoolapp');
	});

	it('converts PascalCase input', () => {
		const names = deriveNames('MyCoolApp');
		expect(names.pascalCase).toBe('MyCoolApp');
		expect(names.kebabCase).toBe('my-cool-app');
		expect(names.camelCase).toBe('myCoolApp');
		expect(names.lowercase).toBe('mycoolapp');
	});

	it('keeps PascalCase input as typed, like netrock init', () => {
		const names = deriveNames('MyAPI');
		expect(names.pascalCase).toBe('MyAPI');
		expect(names.lowercase).toBe('myapi');
	});

	it('derives the slug the way netrock init does', () => {
		expect(deriveNames('Acme').kebabCase).toBe('acme');
		expect(deriveNames('AcmeShop').kebabCase).toBe('acme-shop');
		// Only a lowercase letter followed by an uppercase one gets a hyphen
		expect(deriveNames('MyAPI').kebabCase).toBe('my-api');
		expect(deriveNames('Shop2Go').kebabCase).toBe('shop2go');
		expect(deriveNames('ABCShop').kebabCase).toBe('abcshop');
	});

	it('converts space-separated input', () => {
		const names = deriveNames('my cool app');
		expect(names.pascalCase).toBe('MyCoolApp');
		expect(names.kebabCase).toBe('my-cool-app');
	});

	it('converts dot-separated input', () => {
		const names = deriveNames('my.cool.app');
		expect(names.pascalCase).toBe('MyCoolApp');
		expect(names.kebabCase).toBe('my-cool-app');
	});

	it('converts single word', () => {
		const names = deriveNames('netrock');
		expect(names.pascalCase).toBe('Netrock');
		expect(names.kebabCase).toBe('netrock');
		expect(names.camelCase).toBe('netrock');
		expect(names.lowercase).toBe('netrock');
	});

	it('handles underscore-separated input', () => {
		const names = deriveNames('my_cool_app');
		expect(names.pascalCase).toBe('MyCoolApp');
		expect(names.kebabCase).toBe('my-cool-app');
	});

	it('trims whitespace', () => {
		const names = deriveNames('  my-app  ');
		expect(names.pascalCase).toBe('MyApp');
	});

	it('throws on empty input', () => {
		expect(() => deriveNames('')).toThrow('Project name cannot be empty');
		expect(() => deriveNames('   ')).toThrow('Project name cannot be empty');
	});
});

describe('validateProjectName', () => {
	it('accepts PascalCase and convertible names', () => {
		expect(validateProjectName('Acme')).toBeNull();
		expect(validateProjectName('AcmeShop2')).toBeNull();
		expect(validateProjectName('my-app')).toBeNull();
		expect(validateProjectName('my cool app')).toBeNull();
		expect(validateProjectName('my.app')).toBeNull();
		expect(validateProjectName('my_app')).toBeNull();
	});

	it('rejects empty names', () => {
		expect(validateProjectName('')).not.toBeNull();
		expect(validateProjectName('   ')).not.toBeNull();
	});

	it('rejects names that do not start with a letter', () => {
		expect(validateProjectName('1app')).not.toBeNull();
		expect(validateProjectName('-app')).not.toBeNull();
		expect(validateProjectName('_app')).not.toBeNull();
	});

	it('rejects characters outside the allowed set', () => {
		expect(validateProjectName('my/app')).not.toBeNull();
		expect(validateProjectName('my@app')).not.toBeNull();
		expect(validateProjectName('café')).not.toBeNull();
	});

	it(`rejects names longer than ${MAX_PROJECT_NAME_LENGTH} characters`, () => {
		expect(validateProjectName('A' + 'b'.repeat(MAX_PROJECT_NAME_LENGTH - 1))).toBeNull();
		expect(validateProjectName('A' + 'b'.repeat(MAX_PROJECT_NAME_LENGTH))).not.toBeNull();
	});

	it('measures the length after conversion to PascalCase', () => {
		// 33 characters typed, 32 after the hyphen is dropped
		const typed = 'a' + 'b'.repeat(15) + '-' + 'c'.repeat(16);
		expect(typed.length).toBe(33);
		expect(validateProjectName(typed)).toBeNull();
	});

	it('rejects reserved .NET type names', () => {
		for (const reserved of RESERVED_PROJECT_NAMES) {
			expect(validateProjectName(reserved)).not.toBeNull();
		}
		expect(validateProjectName('task')).not.toBeNull();
	});

	it('rejects the template placeholder', () => {
		expect(validateProjectName('MyProject')).not.toBeNull();
		expect(validateProjectName('my-project')).not.toBeNull();
		expect(validateProjectName('Myproject')).not.toBeNull();
		expect(validateProjectName('MYPROJECT')).not.toBeNull();
	});
});

describe('substituteNamespace', () => {
	it('replaces MyProject and myproject like netrock init', () => {
		const content = [
			'namespace MyProject.WebApi;',
			'image: myproject-api',
			'volume: {INIT_PROJECT_SLUG}-data'
		].join('\n');

		const names = deriveNames('cool-app');
		const result = substituteNamespace(content, names);

		expect(result).toContain('namespace CoolApp.WebApi;');
		expect(result).toContain('image: coolapp-api');
		// The slug placeholder is filled by substitutePlaceholders, not here
		expect(result).toContain('volume: {INIT_PROJECT_SLUG}-data');
	});

	it('leaves other spellings untouched', () => {
		const names = deriveNames('cool-app');
		expect(substituteNamespace('my-project myProject', names)).toBe('my-project myProject');
	});

	it('keeps the PascalCase name as typed', () => {
		const names = deriveNames('MyAPI');
		expect(substituteNamespace('MyProject.Api myproject', names)).toBe('MyAPI.Api myapi');
	});

	it('does not re-match a name that contains myproject', () => {
		const names = deriveNames('Acmemyproject');
		expect(validateProjectName('Acmemyproject')).toBeNull();
		expect(substituteNamespace('namespace MyProject.WebApi; db myproject', names)).toBe(
			'namespace Acmemyproject.WebApi; db acmemyproject'
		);
	});
});

describe('substitutePathNamespace', () => {
	it('replaces PascalCase in file paths', () => {
		const names = deriveNames('cool-app');
		const result = substitutePathNamespace('src/backend/MyProject.WebApi/Program.cs', names);
		expect(result).toBe('src/backend/CoolApp.WebApi/Program.cs');
	});

	it('replaces lowercase in file paths', () => {
		const names = deriveNames('cool-app');
		const result = substitutePathNamespace('deploy/myproject/docker-compose.yml', names);
		expect(result).toBe('deploy/coolapp/docker-compose.yml');
	});

	it('does not re-match a name that contains myproject', () => {
		const names = deriveNames('Acmemyproject');
		const result = substitutePathNamespace('src/backend/MyProject.WebApi/myproject.txt', names);
		expect(result).toBe('src/backend/Acmemyproject.WebApi/acmemyproject.txt');
	});
});
