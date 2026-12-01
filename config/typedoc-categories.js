import { Comment, CommentTag, Converter, ReflectionKind } from 'typedoc';

/**
 * Categories for SDK re-exports whose own doc comments carry no `@category`,
 * so that they are listed next to the related API instead of under "Other".
 * The SDK's own categories, and those of this library, are left as they are.
 * @param {import('typedoc').DeclarationReflection} reflection
 * @returns {string | undefined}
 */
const categoryOf = (reflection) => {
  if (reflection.kindOf(ReflectionKind.Class) && reflection.name.endsWith('Error')) return 'Errors';
  if (['ICache', 'Cacheable', 'InMemoryCache', 'LocalStorageCache'].includes(reflection.name)) {
    return 'Configuration';
  }
  if (reflection.name === 'IsFederatedDomainOptions') return 'Enterprise Connect';
  return undefined;
};

/**
 * TypeDoc plugin, loaded through `plugin` in `typedoc.js`.
 * @param {import('typedoc').Application} app
 */
export const load = (app) => {
  // Categories are assigned when resolving ends, so tags added here are used.
  app.converter.on(Converter.EVENT_RESOLVE_BEGIN, (context) => {
    for (const reflection of context.project.children ?? []) {
      const category = categoryOf(reflection);
      if (!category) continue;
      reflection.comment ??= new Comment();
      if (reflection.comment.getTag('@category')) continue;
      reflection.comment.blockTags.push(
        new CommentTag('@category', [{ kind: 'text', text: category }]),
      );
    }
  });
};
