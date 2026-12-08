import { postController, tagController } from '@lib/composition';
import { notFound } from 'next/navigation';
import BlogEditorTemplate from '@templates/BlogEditor/BlogEditorTemplate';

/** Tag names for the editor's autocomplete, or none if they fail to load. */
async function getTagSuggestions(): Promise<string[]> {
  const result = await tagController.getAllTags();

  return result.success ? result.data.map((tag) => tag.name) : [];
}

/** Post editor: a blank draft, or the post given by `?id=`. */
export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;

  if (!id) {
    return <BlogEditorTemplate tagSuggestions={await getTagSuggestions()} />;
  }

  const [result, tagSuggestions] = await Promise.all([
    postController.getPostById(id),
    getTagSuggestions(),
  ]);

  if (!result.success || !result.data) {
    notFound();
  }

  const post = result.data;

  return (
    <BlogEditorTemplate
      // A fresh editor per post.
      // change the key would re-mount the component
      key={post.id}
      articleId={post.id}
      initialTitle={post.title}
      initialSlug={post.slug}
      initialPublished={post.published}
      initialTags={post.tags.map((tag) => tag.name)}
      tagSuggestions={tagSuggestions}
      initialData={post.content}
    />
  );
}
