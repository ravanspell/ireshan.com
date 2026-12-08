import { currentUser } from '@lib/auth/auth-utils';
import { BaseService, Transactional } from '@lib/core/base.service';
import { PostRepository } from './post.repository';
import { TagService } from '@modules/tag/tag.service';
import { UserService } from '@modules/user/user.service';
import type { CreatePostDto, UpdatePostDto, UpsertPostDto } from './post.dto';
import { deriveExcerpt } from '@lib/editor-content';

/**
 * Post Service
 * Contains business logic for post operations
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

  /**
   * `publishedAt` is stamped the first time a post goes live and kept
   * thereafter, so unpublishing and republishing doesn't rewrite its date.
   */
  private publishedAtFor(published: boolean, existing: Date | null): Date | null {
    if (!published) return existing;
    return existing ?? new Date();
  }

  /**
   * The editor sends tag names; the join table stores ids. Names that don't
   * match an existing tag are created here, so an author never has to register
   * a tag before using it.
   */
  private async resolveTagIds(names: string[]): Promise<string[]> {
    if (names.length === 0) return [];

    const tags = await this.tagService.findOrCreateByNames(names);

    return tags.map((tag) => tag.id);
  }

  // ---------- Public reads ----------

  /**
   * Published posts, newest first. Used by the public blog index, which
   * renders from `excerpt` and so doesn't need the block documents.
   */
  public async getPublishedPosts() {
    return this.postRepository.findAll({ published: true, includeContent: false });
  }

  /**
   * A single published post. Drafts are filtered out in the query, so an
   * unpublished slug is a 404 to the public rather than a leak.
   */
  public async getPublishedPostBySlug(slug: string) {
    const post = await this.postRepository.findBySlug(slug, { publishedOnly: true });

    if (!post) {
      this.notFound('Post');
    }

    // A second query rather than a join: `auth.users` isn't in the Prisma
    // schema, so the post query can't include it.
    return { ...post, author: await this.userService.getPublicProfile(post.authorId) };
  }

  // ---------- Reads that include drafts ----------
  //
  // Unpublished content is not public. Access is checked by the caller (the
  // controller's `@Authenticated()`), not here, so other features can reuse these.

  /** Every post including drafts - the admin list. */
  public async getAllPosts(options?: { includeContent?: boolean }) {
    return this.postRepository.findAll({
      includeContent: options?.includeContent ?? false,
    });
  }

  /**
   * Unpublished posts, last edited first - the admin drafts list. The cards
   * render from `excerpt`; the editor loads content by id.
   */
  public async getDraftPosts() {
    return this.postRepository.findAll({ published: false, includeContent: false });
  }

  /** A post by slug, drafts included. */
  public async getPostBySlug(slug: string) {
    const post = await this.postRepository.findBySlug(slug);

    if (!post) {
      this.notFound('Post');
    }

    return post;
  }

  /** A post by id, drafts included. */
  public async getPostById(id: string) {
    const post = await this.postRepository.findById(id);

    if (!post) {
      this.notFound('Post');
    }

    return post;
  }

  /** Whether a post is live, without loading its content. */
  public async isPublished(id: string): Promise<boolean> {
    const published = await this.postRepository.findPublishedState(id);

    if (published === null) {
      this.notFound('Post', id);
    }

    return published;
  }

  // ---------- Writes ----------

  /** Validates slug uniqueness before inserting. */
  @Transactional()
  public async createPost(data: CreatePostDto) {
    // From the session, never from an argument a caller could set.
    const authorId = currentUser().id;

    if (await this.postRepository.slugExists(data.slug)) {
      this.conflict('A post with this slug already exists');
    }

    const { tagNames, ...fields } = data;

    return this.postRepository.create({
      ...fields,
      authorId,
      excerpt: deriveExcerpt(data.content),
      publishedAt: this.publishedAtFor(data.published, null),
      tagIds: await this.resolveTagIds(tagNames),
    });
  }

  /** Validates slug uniqueness when the slug is being changed. */
  @Transactional()
  public async updatePost(id: string, data: Partial<UpdatePostDto>) {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      this.notFound('Post', id);
    }

    if (data.slug && (await this.postRepository.slugExists(data.slug, id))) {
      this.conflict('A post with this slug already exists');
    }

    const published = data.published ?? existing.published;

    // Listed field by field rather than spread: `UpdatePostDto` carries the
    // post's own `id`, and spreading it would hand Prisma a no-op write of the
    // primary key.
    return this.postRepository.update(id, {
      title: data.title,
      slug: data.slug,
      content: data.content,
      published: data.published,
      // Only recompute the preview when the content actually changed.
      excerpt: data.content ? deriveExcerpt(data.content) : undefined,
      publishedAt: this.publishedAtFor(published, existing.publishedAt),
      // Undefined leaves the existing tags alone; `[]` clears them.
      tagIds: data.tagNames === undefined ? undefined : await this.resolveTagIds(data.tagNames),
    });
  }

  /**
   * Upsert a post (create or update)
   * What the editor calls: create on first save, update on every save after.
   */
  public async upsertPost(data: UpsertPostDto) {
    if (data.id) {
      const { id, ...rest } = data;
      return this.updatePost(id, rest);
    }

    return this.createPost(data);
  }

  /**
   * Back to draft without deleting: the post reappears in `/admin/drafts`.
   *
   * Authorisation, the existence check and the kept `publishedAt` all come from
   * `updatePost`; passing nothing else leaves the content and tags alone.
   */
  public async unpublishPost(id: string) {
    return this.updatePost(id, { published: false });
  }

  /**
   * Permanently delete an unpublished post (its `post_tags` rows cascade).
   *
   * Refuses a published post: the drafts list may be stale, and "Delete draft"
   * must never take a live post down. That's `unpublishPost`'s job.
   */
  public async deleteDraft(id: string) {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      this.notFound('Post', id);
    }

    if (existing.published) {
      this.conflict('This post has been published since the list loaded. Unpublish it first.');
    }

    await this.postRepository.delete(id);
  }

  public async deletePost(id: string) {
    return this.postRepository.delete(id);
  }
}
