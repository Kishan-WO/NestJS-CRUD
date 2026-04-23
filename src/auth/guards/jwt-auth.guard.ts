import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/*
When a request hits a route protected by this guard:

  The Interception: The Guard stops the request before it reaches your Controller logic.

  The Strategy Trigger: It automatically calls the JwtStrategy you wrote.

  The Verdict: If the strategy's validate() method returns a user, the Guard says "Pass" and moves the request to the controller.

  If the strategy fails (token expired, wrong secret, etc.), the Guard says "Halt" and automatically sends back a 401 Unauthorized response to the user.
*/
