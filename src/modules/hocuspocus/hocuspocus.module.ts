import { RoomsModule } from '@modules/rooms/rooms.module';
import { Global, Module } from '@nestjs/common';
import { TokensModule } from './../auth/tokens/tokens.module';
import { HocuspocusService } from './hocuspocus.service';

@Global()
@Module({
  imports: [RoomsModule, TokensModule],
  providers: [HocuspocusService],
})
export class HocuspocusModule {}
