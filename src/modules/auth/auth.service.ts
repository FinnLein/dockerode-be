// auth.service.ts
import { UsersService } from '@modules/users/users.service';
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from 'argon2';
import { AuthorizeDto } from './dto/register.dto';
import { TokensService } from './tokens/tokens.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokensService,
  ) {}

  async register(dto: AuthorizeDto) {
    const { email, password } = dto;

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const user = await this.usersService.create({
      email,
      password: await hash(password),
    });

    const token = await this.tokenService.sign({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, message: 'Вы успешно зарегистрировались' };
  }

  async login(dto: AuthorizeDto) {
    const { email, password } = dto;

    const user = await this.usersService.findByEmail(email);
    if (!user || !user.password) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const isValid = await verify(user.password, password);
    if (!isValid) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const token = await this.tokenService.sign({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, message: 'Вы успешно вошли' };
  }

  async loginAsGuest(name?: string | null) {
    const user = await this.usersService.createGuest(name);

    const token = await this.tokenService.sign({
      id: user.id,
      role: user.role,
    });

    return {
      token,
      user,
      message: 'Гостевой вход выполнен',
    };
  }
}
