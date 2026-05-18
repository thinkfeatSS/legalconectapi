import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VerificationStatus } from '@prisma/client';

@Injectable()
export class AdminResourceService {
  constructor(
    private prisma: PrismaService,
  ) {}

  async verifyLawyer(lawyerProfileId: number) {
    const profile = await this.prisma.lawyerProfile.update({
      where: { id: lawyerProfileId },
      data: { verificationStatus: VerificationStatus.APPROVED, rejectionNote: null },
    });
    return profile;
  }

  async rejectLawyer(lawyerProfileId: number, note: string) {
    const profile = await this.prisma.lawyerProfile.update({
      where: { id: lawyerProfileId },
      data: { verificationStatus: VerificationStatus.REJECTED, rejectionNote: note },
    });
    return profile;
  }

  async getDashboardStats() {
    const [totalLawyers, pendingVerifications, totalClients, activeAppointments] = await Promise.all([
      this.prisma.lawyerProfile.count({ where: { verificationStatus: VerificationStatus.APPROVED } }),
      this.prisma.lawyerProfile.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
      this.prisma.clientProfile.count(),
      this.prisma.appointment.count({ where: { status: { in: ['PENDING', 'CONFIRMED'] } } }),
    ]);

    return { totalLawyers, pendingVerifications, totalClients, activeAppointments };
  }
}
