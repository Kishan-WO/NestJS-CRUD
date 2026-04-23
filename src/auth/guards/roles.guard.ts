import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User, UserRole } from '../entities/user.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  //Reflector -> utility that will help to access metadata

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // retrieve the roles metadata set by the roles decorator

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [
        context.getHandler(), // method level metadata
        context.getClass(), //class level metadata
      ],
    );

    if (!requiredRoles) {
      return true;
    }

    const { user }: { user: User } = context.switchToHttp().getRequest();

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const hasRequiredRole = requiredRoles.some((role) => user.role === role);

    if (!hasRequiredRole) {
      throw new ForbiddenException('Insufficient permission');
    }

    return true;
  }
}

/*
The getAllAndOverride method is doing something very smart:

  It looks at both the Method (e.g., deletePost) and the Class (e.g., PostsController).

  If you set @Roles(UserRole.ADMIN) on the method, it uses that. If not, it checks the class level.

  if (!requiredRoles): If you didn't put a @Roles decorator on a route at all, the guard just says "True" (let everyone in). This makes it flexible.
*/

/*
workflow 
-> client 
-> jwtauthguard 
-> validate the token and attach the current user in the request
-> roles guard check if current user role matches the required role 
-> if match found
-> proceed to controller 
-> if not forbidden exception
*/
