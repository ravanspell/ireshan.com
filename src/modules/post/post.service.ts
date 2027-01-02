import { currentUser } from '@lib/auth/auth-utils';
import { BaseService, Transactional } from '@lib/core/base.service';
import { POST_ERRORS } from '@lib/errors';
import { PostRepository } from './post.repository';
import { TagService } from '@modules/tag/tag.service';
import { UserService } from '@modules/user/user.service';
import type { CreatePostDto, UpdatePostDto, UpsertPostDto } from './post.dto';
import { deriveExcerpt } from '@lib/editor-content';

/**
 * Post rules: what a post holds, when it counts as published, and what may
 * be deleted. Access is not checked here: the controller's `@Authenticated()`
 * does that, so other features can reuse these methods.
 *
 * Other modules are reached through their services, never their repositories.
 */
export class PostService extends BaseService {
  constructor(
    private postRepository: PostRepository,
    private tagService: TagService,
    private userService: UserService,
  ) {
    super();
  }

  // ---------- Public reads ----------

  /**
   * Published posts, newest first: the public blog index. It renders from
   * `excerpt`, so the block documents aren't loaded.
   */
  public async getPublishedPosts() {
    return this.postRepository.findAll({ published: true, includeContent: false });
  }

  /**
   * A published post, with its author's public profile. A draft's slug is
   * filtered out in the query, so it is a 404 to the public, not a leak.
   *
   * @throws NotFoundError (`PST-N-0001`) when no published post has the slug
   */
  public async getPublishedPostBySlug(slug: string) {
    const post = await this.postRepository.findBySlug(slug, { publishedOnly: true });
    if (!post) this.postNotFound();

    // A second query rather than a join: `auth.users` isn't in the Prisma
    // schema, so the post query can't include it.
    return { ...post, author: await this.userService.getPublicProfile(post.authorId) };
  }

  // ---------- Reads that include drafts ----------
  //
  // Drafts are not public: only call these behind an access check.

  /** Every post, drafts included: the admin list. Content only when asked for. */
  public async getAllPosts(options?: { includeContent?: boolean }) {
    return this.postRepository.findAll({
      includeContent: options?.includeContent ?? false,
    });
  }

  /**
   * Unpublished posts, last edited first: the admin drafts list. The cards
   * render from `excerpt`; the editor loads a post's content by id.
   */
  public async getDraftPosts() {
    return this.postRepository.findAll({ published: false, includeContent: false });
  }

  /**
   * A post by slug, drafts included.
   *
   * @throws NotFoundError (`PST-N-0001`) when no post has the slug
   */
  public async getPostBySlug(slug: string) {
    const post = await this.postRepository.findBySlug(slug);
    if (!post) this.postNotFound();
    return post;
  }

  /**
   * A post by id, drafts included: what the editor loads.
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   */
  public async getPostById(id: string) {
    const post = await this.postRepository.findById(id);
    if (!post) this.postNotFound();
    return post;
  }

  /**
   * Whether a post is live, without loading its content. The controller uses
   * it to tell whether a save publishes or unpublishes.
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   */
  public async isPublished(id: string): Promise<boolean> {
    const published = await this.postRepository.findPublishedState(id);
    if (published === null) this.postNotFound();
    return published;
  }

  // ---------- Writes ----------

  /**
   * Creates a post, written by the signed-in user.
   *
   * @throws ConflictError (`PST-C-0001`) when another post has the slug
   */
  @Transactional()
  public async createPost(data: CreatePostDto) {
    // From the session, never from an argument a caller could set.
    const authorId = currentUser().id;

    if (await this.postRepository.slugExists(data.slug)) this.slugTaken();

    const { tagNames, ...fields } = data;

    return this.postRepository.create({
      ...fields,
      authorId,
      excerpt: deriveExcerpt(data.content),
      publishedAt: this.publishedAtFor(data.published, null),
      tagIds: await this.resolveTagIds(tagNames),
    });
  }

  /**
   * Updates the fields given; a field left out keeps its value.
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   * @throws ConflictError (`PST-C-0001`) when the new slug belongs to another post
   */
  @Transactional()
  public async updatePost(id: string, data: Partial<UpdatePostDto>) {
    const existing = await this.postRepository.findById(id);
    if (!existing) this.postNotFound();

    if (data.slug && (await this.postRepository.slugExists(data.slug, id))) this.slugTaken();

    const published = data.published ?? existing.published;

    // Listed field by field rather than spread: `UpdatePostDto` carries the
    // post's own `id`, and spreading it would hand Prisma a no-op write of the
    // primary key.
    return this.postRepository.update(id, {
      title: data.title,
      slug: data.slug,
      content: data.content,
      published: data.published,
      // Recomputed only when the content changed.
      excerpt: data.content ? deriveExcerpt(data.content) : undefined,
      publishedAt: this.publishedAtFor(published, existing.publishedAt),
      // `undefined` leaves the tags alone; `[]` clears them.
      tagIds: data.tagNames === undefined ? undefined : await this.resolveTagIds(data.tagNames),
    });
  }

  /**
   * What the editor's save calls: creates the post on the first save (no
   * `id` yet), and updates it on every save after.
   */
  public async upsertPost(data: UpsertPostDto) {
    if (data.id) {
      const { id, ...rest } = data;
      return this.updatePost(id, rest);
    }

    return this.createPost(data);
  }

  /**
   * Takes a post back to draft without deleting it, so it reappears in
   * `/admin/drafts`. Content, tags and `publishedAt` stay as they are.
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   */
  public async unpublishPost(id: string) {
    return this.updatePost(id, { published: false });
  }

  /**
   * Permanently deletes an unpublished post (its `post_tags` rows cascade).
   *
   * Refuses a published post: the drafts list may be stale, and "Delete
   * draft" must never take a live post down (that's `unpublishPost`'s job).
   * The delete only matches a draft in the same statement, so a post
   * published a moment ago is refused too, never deleted.
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   * @throws ConflictError (`PST-C-0002`) when the post is published
   */
  public async deleteDraft(id: string) {
    if (await this.postRepository.deleteDraft(id)) return;

    // Nothing was deleted: there's no such post, or it's published.
    if ((await this.postRepository.findPublishedState(id)) === null) this.postNotFound();
    this.conflict('This post has been published since the list loaded. Unpublish it first.', {
      errorCode: POST_ERRORS.PUBLISHED_SINCE_LOADED,
    });
  }

  /**
   * Permanently deletes a post, published or not (its `post_tags` rows cascade).
   *
   * @throws NotFoundError (`PST-N-0001`) when there is no such post
   */
  public async deletePost(id: string) {
    // Checked first: Prisma's `delete` throws on a missing row, which would
    // reach the user as an unexpected error rather than a 404.
    if ((await this.postRepository.findPublishedState(id)) === null) this.postNotFound();
    await this.postRepository.delete(id);
  }

  // ---------- Helpers ----------

  /**
   * `publishedAt` is stamped the first time a post goes live and kept after
   * that, so unpublishing and republishing doesn't change its date.
   */
  private publishedAtFor(published: boolean, existing: Date | null): Date | null {
    if (!published) return existing;
    return existing ?? new Date();
  }

  /**
   * Tag ids for the tag names the editor sends. A name with no tag yet gets
   * one, so an author never has to create a tag before using it.
   */
  private async resolveTagIds(names: string[]): Promise<string[]> {
    if (names.length === 0) return [];

    const tags = await this.tagService.findOrCreateByNames(names);
    return tags.map((tag) => tag.id);
  }

  private postNotFound(): never {
    this.notFound('Post', { errorCode: POST_ERRORS.NOT_FOUND });
  }

  /**
   * The check before a write gives the author a clear message. It isn't a
   * guarantee: two saves racing for one slug both pass it, and the column's
   * unique index refuses the second, which reaches the user as `SYS-S-0001`.
   */
  private slugTaken(): never {
    this.conflict('A post with this slug already exists', { errorCode: POST_ERRORS.SLUG_TAKEN });
  }
}
