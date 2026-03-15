import { Body, Controller, Get, Post, Session } from '@nestjs/common';
import { UserService } from './user.service';
import { LoginUserDto } from './dto/login-user.dto';

export interface MySession extends Record<string, any> {
  user?: {
    username: string;
  };
}

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('init')
  async initData() {
    await this.userService.initData();
    return 'Init done';
  }

  @Post('login')
  async login(@Body() loginUser: LoginUserDto, @Session() session: MySession) {
    const user = await this.userService.login(loginUser);

    session.user = {
      username: user.username,
    };

    return 'login success';
  }
}
