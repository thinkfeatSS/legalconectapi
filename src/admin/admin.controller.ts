import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminResourceService } from './admin-resource.service';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminResourceService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getDashboardStats();
  }

  @Patch('lawyers/:id/verify')
  verifyLawyer(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.verifyLawyer(id);
  }

  @Patch('lawyers/:id/reject')
  rejectLawyer(@Param('id', ParseIntPipe) id: number, @Body() body: { note: string }) {
    return this.adminService.rejectLawyer(id, body.note);
  }
}
