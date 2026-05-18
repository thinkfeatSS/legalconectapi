import { Module } from '@nestjs/common';
import AdminJS from 'adminjs';
import { AdminModule as AdminJSModule } from '@adminjs/nestjs';
import { Database, Resource, getModelByName } from '@adminjs/prisma';
import { PrismaClient } from '@prisma/client';
import { AdminResourceService } from './admin-resource.service';
import { AdminController } from './admin.controller';

AdminJS.registerAdapter({ Database, Resource });

const prisma = new PrismaClient();

@Module({
  imports: [
    AdminJSModule.createAdminAsync({
      useFactory: () => ({
        adminJsOptions: {
          rootPath: '/admin',
          branding: {
            companyName: 'LegalConnect Admin',
            logo: false,
          },
          resources: [
            {
              resource: { model: getModelByName('LawyerProfile'), client: prisma },
              options: {
                listProperties: ['id', 'fullName', 'barCouncilNumber', 'verificationStatus', 'avgRating', 'createdAt'],
                filterProperties: ['verificationStatus'],
                actions: {
                  verify: {
                    actionType: 'record',
                    label: 'Verify',
                    icon: 'Check',
                    component: false,
                    handler: async (request, response, context) => {
                      const { record, currentAdmin } = context;
                      await prisma.lawyerProfile.update({
                        where: { id: Number(record.params.id) },
                        data: { verificationStatus: 'APPROVED', rejectionNote: null },
                      });
                      return { record: record.toJSON(currentAdmin), notice: { message: 'Lawyer verified', type: 'success' } };
                    },
                  },
                  reject: {
                    actionType: 'record',
                    label: 'Reject',
                    icon: 'X',
                    component: false,
                    handler: async (request, response, context) => {
                      const { record, currentAdmin } = context;
                      const note = request.payload?.rejectionNote ?? 'License not valid';
                      await prisma.lawyerProfile.update({
                        where: { id: Number(record.params.id) },
                        data: { verificationStatus: 'REJECTED', rejectionNote: note },
                      });
                      return { record: record.toJSON(currentAdmin), notice: { message: 'Lawyer rejected', type: 'info' } };
                    },
                  },
                },
              },
            },
            {
              resource: { model: getModelByName('User'), client: prisma },
              options: {
                listProperties: ['id', 'email', 'role', 'isActive', 'createdAt'],
                editProperties: ['isActive'],
                properties: {
                  passwordHash: { isVisible: { list: false, edit: false, filter: false, show: false } },
                },
              },
            },
            {
              resource: { model: getModelByName('Appointment'), client: prisma },
              options: {
                listProperties: ['id', 'appointmentDate', 'startTime', 'type', 'status'],
                filterProperties: ['status', 'type'],
              },
            },
            {
              resource: { model: getModelByName('Review'), client: prisma },
              options: {
                listProperties: ['id', 'rating', 'comment', 'createdAt'],
                actions: { delete: { isAccessible: false } },
              },
            },
            {
              resource: { model: getModelByName('Specialization'), client: prisma },
              options: {},
            },
            {
              resource: { model: getModelByName('ClientProfile'), client: prisma },
              options: {
                listProperties: ['id', 'fullName', 'photoUrl', 'createdAt'],
              },
            },
            // ── New: Case Management ──────────────────────────────────────────
            {
              resource: { model: getModelByName('Case'), client: prisma },
              options: {
                listProperties: ['id', 'caseNumber', 'title', 'caseType', 'status', 'courtName', 'courtProvince', 'createdAt'],
                filterProperties: ['status', 'caseType', 'courtProvince'],
                editProperties: ['status'],
                actions: {
                  close: {
                    actionType: 'record',
                    label: 'Close Case',
                    icon: 'X',
                    component: false,
                    handler: async (request, response, context) => {
                      const { record, currentAdmin } = context;
                      await prisma.case.update({
                        where: { id: Number(record.params.id) },
                        data: { status: 'CLOSED' },
                      });
                      return { record: record.toJSON(currentAdmin), notice: { message: 'Case closed', type: 'success' } };
                    },
                  },
                },
              },
            },
            {
              resource: { model: getModelByName('HearingEntry'), client: prisma },
              options: {
                listProperties: ['id', 'hearingDate', 'hearingTime', 'courtRoom', 'judge', 'status', 'createdAt'],
                filterProperties: ['status'],
                actions: { delete: { isAccessible: false } },
              },
            },
            {
              resource: { model: getModelByName('CaseDocument'), client: prisma },
              options: {
                listProperties: ['id', 'title', 'category', 'fileUrl', 'isSharedWithClient', 'createdAt'],
                filterProperties: ['category'],
                properties: {
                  fileUrl: { type: 'string' },
                },
              },
            },
            {
              resource: { model: getModelByName('ESignatureRequest'), client: prisma },
              options: {
                listProperties: ['id', 'status', 'createdAt', 'signedAt'],
                filterProperties: ['status'],
                actions: { edit: { isAccessible: false }, delete: { isAccessible: false } },
              },
            },
            {
              resource: { model: getModelByName('LawFirm'), client: prisma },
              options: {
                listProperties: ['id', 'name', 'city', 'province', 'barAssociation', 'isVerified', 'createdAt'],
                filterProperties: ['isVerified', 'province'],
                editProperties: ['isVerified'],
              },
            },
            {
              resource: { model: getModelByName('FirmMember'), client: prisma },
              options: {
                listProperties: ['id', 'firmId', 'lawyerId', 'role', 'joinedAt'],
                filterProperties: ['role'],
                actions: { edit: { isAccessible: false } },
              },
            },
          ],
        },
        auth: {
          authenticate: async (email: string, password: string) => {
            const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@legalconnect.pk';
            const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@123';
            if (email === adminEmail && password === adminPassword) {
              return { email, role: 'admin' };
            }
            return null;
          },
          cookieName: 'legalconnect-admin',
          cookiePassword: process.env.ADMIN_COOKIE_SECRET ?? 'super-secret-cookie-password-32chars',
        },
        sessionOptions: {
          resave: false,
          saveUninitialized: false,
          secret: process.env.ADMIN_COOKIE_SECRET ?? 'super-secret-cookie-password-32chars',
        },
      }),
    }),
  ],
  providers: [AdminResourceService],
  controllers: [AdminController],
})
export class AdminModule {}
