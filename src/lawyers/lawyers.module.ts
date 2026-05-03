import { Module } from '@nestjs/common';
import { LawyersService } from './lawyers.service';
import { LawyersController } from './lawyers.controller';
import { SearchModule } from '../search/search.module';

@Module({
  imports: [SearchModule],
  providers: [LawyersService],
  controllers: [LawyersController],
  exports: [LawyersService],
})
export class LawyersModule {}
