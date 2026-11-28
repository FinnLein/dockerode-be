import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { RoomRole } from 'src/generated/prisma/enums';

export class UpdateMemberRoleDto {
  @IsUUID('4', { message: 'roomId должен быть валидным UUID v4' })
  @IsNotEmpty({ message: 'roomId не может быть пустым' })
  roomId: string;

  @IsEnum(RoomRole, { message: 'Указана некорректная роль участника' })
  @IsNotEmpty({ message: 'role не может быть пустым' })
  role: RoomRole;
}
