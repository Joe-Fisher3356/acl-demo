import { Reflector } from '@nestjs/core';

// 方式 A：使用最新的 createDecorator (推荐)
export const RequirePermission = Reflector.createDecorator<string>();

// 方式 B：使用传统包装 (如果你习惯这种写法)
// import { SetMetadata } from '@nestjs/common';
// export const RequirePermission = (permission: string) => SetMetadata('permission', permission);
