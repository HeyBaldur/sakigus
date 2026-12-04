import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';
import { noCommentsRule } from '../../tools/eslint/noCommentsRule.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

const commentFound = [{ messageId: 'commentFound' }];

ruleTester.run('no-comments', noCommentsRule, {
  valid: [
    'const speed = 1;',
    '// eslint-disable-next-line no-console\nconsole.log(1);',
    '// @ts-expect-error missing typing\nconst value: number = "x";',
    '/// <reference types="vite/client" />',
    '// prettier-ignore\nconst matrix = [1,0,0,1];',
  ],
  invalid: [
    { code: '// explains something\nconst speed = 1;', errors: commentFound },
    { code: '/* block */ const speed = 1;', errors: commentFound },
    { code: '/** jsdoc */\nfunction jump() {}', errors: commentFound },
    { code: '// TODO later\nconst speed = 1;', errors: commentFound },
    { code: '// const disabled = 1;\nconst speed = 1;', errors: commentFound },
  ],
});
