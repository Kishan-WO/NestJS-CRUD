import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../entities/user.entity';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/*
Roles decorator allows you to specify who (which rank) is allowed to enter a specific room

Roles is a function that accepts multiple roles (thanks to the ...roles spread operator) and attaches them to the route handler.

SetMetadata - Store a list of allowed roles under the key named 'roles'

It just "tags" the routes with permission requirements. You still need a RolesGuard to read these tags and compare them against the user.role inside the JWT.
*/
