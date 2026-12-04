const allowedDirectivePatterns = [
  /^\s*eslint-(disable|enable)(-next-line|-line)?(\s|$)/,
  /^\s*@ts-expect-error(\s|$)/,
  /^\s*prettier-ignore(\s|$)/,
  /^\s*@vite-ignore\s*$/,
  /^\/\s*<reference\s/,
];

export const isAllowedDirective = (commentText) =>
  allowedDirectivePatterns.some((pattern) => pattern.test(commentText));

export const noCommentsRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow comments in source code except essential tooling directives',
    },
    schema: [],
    messages: {
      commentFound:
        'Comments are not allowed. Explain intent with names, small functions, tests or docs/.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Shebang' || isAllowedDirective(comment.value)) {
            continue;
          }
          context.report({ loc: comment.loc, messageId: 'commentFound' });
        }
      },
    };
  },
};

export const localPlugin = {
  meta: { name: 'climb-the-ladder-local' },
  rules: { 'no-comments': noCommentsRule },
};
