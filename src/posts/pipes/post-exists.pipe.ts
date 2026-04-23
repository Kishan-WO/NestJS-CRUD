/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  ArgumentMetadata,
  Injectable,
  NotFoundException,
  PipeTransform,
} from '@nestjs/common';
import { PostsService } from '../posts.service';

@Injectable()
export class PostExistsPipe implements PipeTransform {
  constructor(private readonly postsService: PostsService) {}

  transform(value: number, _metadata: ArgumentMetadata): number {
    try {
      this.postsService.findOne(value);
    } catch {
      throw new NotFoundException(`Post with ID ${value} not found`);
    }
    return value;
  }
}
