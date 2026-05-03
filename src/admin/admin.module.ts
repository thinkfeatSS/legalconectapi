import { Module } from '@nestjs/common';
import AdminJS from 'adminjs';
import { AdminModule as AdminJSModule } from '@adminjs/nestjs';
import { Database, Resource, getModelByName } from '@adminjs/prisma';
import { PrismaClient } from '@prisma/client';
import { AdminResourceService } from './admin-resource.service';
import { AdminController } from './admin.controller';
import { SearchModule } from '../search/search.module';

AdminJS.registerAdapter({ Database, Resource });

const prisma = new PrismaClient();

@Module({
  imports: [
    SearchModule,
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
