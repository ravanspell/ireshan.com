import { Authenticated } from '@lib/auth/authenticated';
import { BaseService, Transactional, IsolationLevel } from '@lib/core/base.service';
import { TagRepository } from './tag.repository';
import type { CreateTagDto, UpdateTagDto } from './tag.dto';

/**
 * Tag Service
 * Contains business logic for tag operations
 */
export class TagService extends BaseService {
  constructor(private tagRepository: TagRepository) {
    super();
  }

  /** Validates slug and name uniqueness before inserting. */
  @Transactional({ isolationLevel: IsolationLevel.Serializable })
  public async createTag(data: CreateTagDto) {
    const slugExists = await this.tagRepository.slugExists(data.slug);
    if (slugExists) {
      this.conflict('A tag with this slug already exists');
    }

    const nameExists = await this.tagRepository.nameExists(data.name);
    if (nameExists) {
      this.conflict('A tag with this name already exists');
    }

    return this.tagRepository.create(data);
  }

  public async getTagBySlug(slug: string) {
    const tag = await this.tagRepository.findBySlug(slug);

    if (!tag) {
      this.notFound('Tag');
    }

    return tag;
  }

  public async getTagById(id: string) {
    const tag = await this.tagRepository.findById(id);

    if (!tag) {
      this.notFound('Tag');
    }

    return tag;
  }

  public async getAllTags() {
    return this.tagRepository.findAll();
  }

  /**
   * Resolve tag names to tags, creating the ones that don't exist yet - what
   * the post module calls when an author saves a post with free-text tags.
   * Creates rows, so it requires a session; a decorated caller's session is
   * reused rather than looked up again.
   */
  @Authenticated()
  public async findOrCreateByNames(names: string[]) {
    if (names.length === 0) return [];

    return this.tagRepository.findOrCreateManyByName(names);
  }

  /** Validates slug and name uniqueness when they are being changed. */
  @Transactional({ isolationLevel: IsolationLevel.Serializable })
  public async updateTag(id: string, data: Partial<UpdateTagDto>) {
    if (data.slug) {
      const slugExists = await this.tagRepository.slugExists(data.slug, id);
      if (slugExists) {
        this.conflict('A tag with this slug already exists');
      }
    }

    if (data.name) {
      const nameExists = await this.tagRepository.nameExists(data.name, id);
      if (nameExists) {
        this.conflict('A tag with this name already exists');
      }
    }

    return this.tagRepository.update(id, data);
  }

  public async deleteTag(id: string) {
    return this.tagRepository.delete(id);
  }
}
