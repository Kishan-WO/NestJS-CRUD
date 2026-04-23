import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../entities/user.entity';

// NestJS utility used to create your own @ decorators for route parameters.
// It extracts the user (which was put there by the JwtAuthGuard) and hands it directly to your controller method.
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const { user }: { user: User } = ctx.switchToHttp().getRequest();
    return user;
  },
);
