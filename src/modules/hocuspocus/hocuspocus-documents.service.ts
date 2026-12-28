import { Injectable } from '@nestjs/common';
import { HocuspocusService } from './hocuspocus.service';

@Injectable()
export class HocuspocusDocumentsService {
  constructor(private readonly hocuspocusService: HocuspocusService) {}

  getDocument(roomId: string) {
    return this.hocuspocusService.getDocument(roomId);
  }

  replaceDocumentCode(roomId: string, code: string) {
    const document = this.getDocument(roomId);

    if (!document) {
      throw new Error(`Document ${roomId} is not loaded`);
    }

    const textCode = document.getText('code');

    document.transact(() => {
      textCode.delete(0, textCode.length);
      textCode.insert(0, code);
    }, 'server:replace-code');
  }
}
