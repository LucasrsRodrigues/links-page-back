import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from 'generated/prisma';

export const GetUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return null;
    }

    // Se especificar uma propriedade, retorna só ela
    if (data) {
      return user[data];
    }

    // Se não especificar, retorna o usuário completo
    return user;
  },
);