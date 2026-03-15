import { RedisService } from './redis/redis.service';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { UserService } from './user/user.service';
import { RequirePermission } from './permission.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  // --- 依赖注入部分 ---
  // 使用属性注入的方式引入依赖。注意：由于这些都是类(Class)，其实用 constructor 注入会更简洁。

  constructor(
    private userService: UserService,
    private reflector: Reflector,
    private redisService: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    // 1. 身份校验：从 session 中获取用户信息
    const user = request.session.user;
    if (!user) {
      throw new UnauthorizedException('用户未登录');
    }

    // 2. 尝试从 Redis 缓存获取权限列表
    // 键名格式如：user_admin_permissions
    let permissions = await this.redisService.listGet(
      `user_${user.username}_permissions`,
    );

    // 3. 缓存穿透处理：如果 Redis 里没拿到数据（长度为 0）
    if (permissions.length === 0) {
      // 从数据库中查找用户及其关联的权限信息
      const foundUser = await this.userService.findByUserName(user.username);

      if (!foundUser) {
        throw new UnauthorizedException('用户不存在');
      }

      // 提取权限名称数组，例如：['query_aaa', 'edit_bbb']
      permissions = foundUser.permissions.map((item) => item.name);

      // 将权限列表存入 Redis，并设置有效期为 30 分钟 (60秒 * 30)
      await this.redisService.listSet(
        `user_${user.username}_permissions`,
        permissions,
        60 * 30,
      );
    }

    // 4. 获取当前接口要求的权限元数据
    // 使用了之前定义的 RequirePermission 装饰器引用
    const requiredPermission = this.reflector.get(
      RequirePermission,
      context.getHandler(),
    );

    // 5. 权限比对
    // 如果接口要求的权限在用户的权限列表中，则放行；否则抛出 401
    if (permissions.some((item) => item === requiredPermission)) {
      return true;
    } else {
      throw new UnauthorizedException('没有权限访问该接口');
    }
  }
}
