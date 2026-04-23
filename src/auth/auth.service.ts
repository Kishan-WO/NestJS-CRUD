/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User, UserRole } from './entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { JwtPayload } from './strategies/jwt.strategy';
import { ConfigService } from '@nestjs/config';
import { UserEventsService } from '@/events/user-events.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private readonly userEventService: UserEventsService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException(
        'Email already in use! Please try with a different email',
      );
    }

    const hashedPassword = await this.hashPassword(registerDto.password);

    const newUser = this.usersRepository.create({
      name: registerDto.name,
      email: registerDto.email,
      password: hashedPassword,
      role: UserRole.USER,
    });

    const { password, ...result } = await this.usersRepository.save(newUser);

    this.userEventService.emitUserRegistered(newUser);

    return {
      user: result,
      message: 'Registration Successfully! Please login to continue.',
    };
  }

  async createAdmin(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException(
        'Email already in use! Please try with a different email',
      );
    }

    const hashedPassword = await this.hashPassword(registerDto.password);

    const newUser = this.usersRepository.create({
      name: registerDto.name,
      email: registerDto.email,
      password: hashedPassword,
      role: UserRole.ADMIN,
    });

    const { password, ...result } = await this.usersRepository.save(newUser);

    return {
      user: result,
      message: 'Admin User Created Successfully! Please login to continue.',
    };
  }

  async getUserById(userId: number) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User Not Found!');
    }

    return user;
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersRepository.findOne({
      where: { email: loginDto.email },
      select: ['password', 'id', 'name', 'email', 'role'],
    });

    if (
      !user ||
      !(await this.verifyPassword(loginDto.password, user.password))
    ) {
      throw new UnauthorizedException(
        'Invalid credentials or account not exists',
      );
    }

    const tokens = this.generateTokens(user);
    const { password, ...result } = user;
    return {
      user: result,
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload: JwtPayload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwt.refresh_secret'),
      });

      console.log(payload);

      const user = await this.usersRepository.findOne({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid token1');
      }

      return this.generateAccessToken(user);
    } catch (e) {
      throw new UnauthorizedException('Invalid token2');
    }
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  private async verifyPassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  private generateTokens(user: User) {
    return {
      accessToken: this.generateAccessToken(user),
      refreshToken: this.generateRefreshToken(user),
    };
  }

  private generateAccessToken(user: User): string {
    // Payload includes email, sub (user id), and role for RBAC
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };

    return this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.access_secret')!,
      expiresIn:
        this.configService.get<JwtSignOptions['expiresIn']>(
          'jwt.access_expire',
        )!,
    });
  }

  private generateRefreshToken(user: User): string {
    const payload = { sub: user.id };

    return this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.refresh_secret')!,
      expiresIn:
        this.configService.get<JwtSignOptions['expiresIn']>(
          'jwt.refresh_expire',
        )!,
    });
  }
}
