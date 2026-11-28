import { Body, Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { RoomsMembersService } from './rooms-members.service';
import { JwtAuthGuard } from '@shared/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

@Controller('rooms')
export class RoomsMembersController {
  constructor(private readonly roomsMembersService: RoomsMembersService) {}

  @UseGuards(JwtAuthGuard)
  @Patch(`members/:userId/role`)
  updateMemberRole(
    @CurrentUser('id') ownerId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.roomsMembersService.updateMemberRole(ownerId, userId, dto);
  }
}
