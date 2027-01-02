import { BaseController } from '@lib/core/base.controller';
import { POST_ERRORS } from '@lib/errors';
import { PostService } from './post.service';
import { assertPermissions } from '@lib/auth/permission-utils';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { PERMISSIONS } from '@lib/constants/permissions';
import {
  createPostSchema,
  deleteDraftSchema,
  unpublishPostSchema,
  updatePostSchema,
  upsertPostSchema,
} from './post.dto';
import { ROUTES } from '@lib/constants/routes';

/**
 * Post Controller
 * Handles Server Actions for post operations
 */
export class PostController extends BaseController {
  /** Post input that fails its schema comes back as `PST-V-0001`. */
  protected readonly validationCode = POST_ERRORS.INVALID_INPUT;

  constructor(private postService: PostService) {
    super();
  }

  /**
   * Pages that show a post: the blog index, the post itself (when its slug is
   * known) and the admin lists.
   */
  private revalidatePostPages(slug?: string) {
    this.revalidate(
      ROUTES.BLOG.INDEX,
      ...(slug ? [ROUTES.BLOG.POST(slug)] : []),
      ROUTES.ADMIN.DASHBOARD,
      ROUTES.ADMIN.DRAFTS,
    );
  }

  /**
   * Changing whether a post is live needs `post:publish` on top of the
   * `post:write` the write methods require. Only the data can tell: the
   * editor's save sends `published` every time, so it is compared with the
   * stored state. Editing a live post that stays live needs only `post:write`.
   *
   * @param id The post being updated, or undefined for a new post.
   * @throws ForbiddenError, which `run()` turns into a `FORBIDDEN` result.
   */
  private async assertCanSetPublished(id: string | undefined, published: boolean | undefined) {
    if (published === undefined) return;

    const current = id ? await this.postService.isPublished(id) : false;
    if (published !== current) {
      assertPermissions(PERMISSIONS.POST_PUBLISH);
    }
  }

  // ---------- Writes ----------

  /**
   * Create a new post
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_WRITE] })
  public createPost(formData: FormData) {
    const input = {
      title: formData.get('title'),
      slug: formData.get('slug'),
      content: formData.get('content'),
      tagNames: formData.getAll('tagNames'),
    };

    return this.runValidated(createPostSchema, input, 'Failed to create post', async (data) => {
      await this.assertCanSetPublished(undefined, data.published);
      const post = await this.postService.createPost(data);
      this.revalidatePostPages(post.slug);
      return post;
    });
  }

  /**
   * Update an existing post
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_WRITE] })
  public updatePost(formData: FormData) {
    const input = {
      id: formData.get('id'),
      title: formData.get('title'),
      slug: formData.get('slug'),
      content: formData.get('content'),
      // Absent means "leave the tags as they are", so an empty field list
      // must stay undefined rather than becoming an empty array.
      tagNames: formData.has('tagNames') ? formData.getAll('tagNames') : undefined,
    };

    return this.runValidated(updatePostSchema, input, 'Failed to update post', async (data) => {
      await this.assertCanSetPublished(data.id, data.published);
      const post = await this.postService.updatePost(data.id, data);
      this.revalidatePostPages(post.slug);
      return post;
    });
  }

  /**
   * Upsert a post (create or update) - what the editor's save calls.
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_WRITE] })
  public upsertPost(input: unknown) {
    return this.runValidated(upsertPostSchema, input, 'Failed to save post', async (data) => {
      await this.assertCanSetPublished(data.id, data.published);
      const post = await this.postService.upsertPost(data);
      this.revalidatePostPages(post.slug);
      return post;
    });
  }

  /**
   * Move a published post back to draft
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_PUBLISH] })
  public unpublishPost(id: string) {
    return this.runValidated(
      unpublishPostSchema,
      { id },
      'Failed to unpublish post',
      async (data) => {
        const post = await this.postService.unpublishPost(data.id);
        // The index loses a card and the post's URL 404s.
        this.revalidatePostPages(post.slug);
        // No payload - the caller needs the outcome, not the block document.
      },
    );
  }

  /**
   * Permanently delete an unpublished post
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_DELETE] })
  public deleteDraft(id: string) {
    return this.runValidated(deleteDraftSchema, { id }, 'Failed to delete draft', async (data) => {
      await this.postService.deleteDraft(data.id);
      // Drafts aren't on the blog; only the admin lists change.
      this.revalidate(ROUTES.ADMIN.DASHBOARD, ROUTES.ADMIN.DRAFTS);
    });
  }

  /**
   * Delete a post
   * Server Action handler
   */
  @Authenticated({ permissions: [PERMISSIONS.POST_DELETE] })
  public deletePost(id: string) {
    return this.run('Failed to delete post', async () => {
      await this.postService.deletePost(id);
      this.revalidatePostPages();
    });
  }

  // ---------- Reads ----------

  /** Get a published post by slug - the public blog route. */
  public getPublishedPostBySlug(slug: string) {
    return this.run('Post not found', () => this.postService.getPublishedPostBySlug(slug));
  }

  /** Get all published posts - the public blog index. */
  public getPublishedPosts() {
    return this.run('Failed to fetch posts', () => this.postService.getPublishedPosts());
  }

  /** Get a post by slug including drafts. Requires `post:read`. */
  @Authenticated({ permissions: [PERMISSIONS.POST_READ] })
  public getPostBySlug(slug: string) {
    return this.run('Post not found', () => this.postService.getPostBySlug(slug));
  }

  /** Get a post by id including drafts - what the editor loads. Requires `post:read`. */
  @Authenticated({ permissions: [PERMISSIONS.POST_READ] })
  public getPostById(id: string) {
    return this.run('Post not found', () => this.postService.getPostById(id));
  }

  /** Get all posts including drafts - the admin list. Requires `post:read`. */
  @Authenticated({ permissions: [PERMISSIONS.POST_READ] })
  public getAllPosts(options?: { includeContent?: boolean }) {
    return this.run('Failed to fetch posts', () => this.postService.getAllPosts(options));
  }

  /** Unpublished posts only - the admin drafts list. Requires `post:read`. */
  @Authenticated({ permissions: [PERMISSIONS.POST_READ] })
  public getDraftPosts() {
    return this.run('Failed to fetch drafts', () => this.postService.getDraftPosts());
  }
}
