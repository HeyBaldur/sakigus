import type { ESLint, Rule } from 'eslint';

export declare const isAllowedDirective: (commentText: string) => boolean;
export declare const noCommentsRule: Rule.RuleModule;
export declare const localPlugin: ESLint.Plugin;
