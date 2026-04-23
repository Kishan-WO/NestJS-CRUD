import { ThrottlerModule } from '@nestjs/throttler';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PostsModule } from './posts/posts.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './posts/entities/post.entity';
import { AuthModule } from './auth/auth.module';
import { User } from './auth/entities/user.entity';
import { ConfigModule, ConfigService } from '@nestjs/config';
import envConfig from './config/env.config';
import { CacheModule } from '@nestjs/cache-manager';
import { FileUploadModule } from './file-upload/file-upload.module';
import { File } from './file-upload/entities/file.entity';
import { EventsModule } from './events/events.module';
import { LoggerMiddleware } from './common/middlewares/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [envConfig],
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 10,
        },
      ],
    }),
    CacheModule.register({
      isGlobal: true,
      ttl: 30000,
      max: 100,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.name'),
        entities: [Post, User, File],
        synchronize: true,
      }),
    }),
    PostsModule,
    AuthModule,
    FileUploadModule,
    EventsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    //apply the middleware for all the routes
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}

/*
That is a great way to think about it! In the world of Dependency Injection (DI), you can think of the providers array as the "Registry" of objects that NestJS needs to create and manage so that they are ready to be used the moment your app starts.

Here is exactly how that process works:

  1. The "Blueprints" vs. "Buildings"
    When you write class AuthService {}, you’ve only created a blueprint. You can’t use it yet because it hasn't been instantiated (turned into a real object).

    Putting AuthService in the providers array tells NestJS: "Hey, look at this blueprint. When the module starts, I want you to build one 'instance' of this and keep it in your pocket."

  2. The "Starts Before Running" Part
    You are correct—NestJS goes through a Bootstrap Phase before your API actually starts listening for requests. During this phase:

    It looks at the providers array.

    It checks if those providers need anything else (like a Database Repository).

    It creates them in the correct order.

    It "injects" them into your Controllers' constructors.

  3. Why are some things NOT in providers?
    You'll notice that Controllers are in their own array, and Modules are in imports.

    Providers are specifically for "Services" or "Logic Classes"—things that provide a specific function (like hashing a password or checking a database).

    If a class isn't in providers, NestJS won't know how to "Inject" it into another class.

A Practical Example
  Imagine your AuthModule is like a Kitchen:

  Providers: These are your Chefs (AuthService) and Security Guards (RolesGuard). You hire them (initiate them) before the restaurant opens.

  Controllers: This is the Waiter. He takes the orders from the customers and passes them to the Chefs.

  Exports: This is like a Delivery Window. It’s the only way a Chef from your kitchen can go help out in the "Posts Kitchen" next door.
*/
