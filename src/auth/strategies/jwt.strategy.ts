/* eslint-disable @typescript-eslint/no-unused-vars */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './../auth.service';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '../entities/user.entity';

export type JwtPayload = {
  email: string;
  sub: number;
  role: UserRole;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: 'JWT_ACCESS_SECRET',
    });
  }

  // this will only run if above jwt conditions are satisfied
  async validate(payload: JwtPayload) {
    try {
      const user = await this.authService.getUserById(payload.sub);

      console.log(user);

      // attach in req.user
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: payload.role,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid Token');
    }
  }
}
