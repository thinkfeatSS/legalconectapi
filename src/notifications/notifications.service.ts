import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private config: ConfigService) {}

  onModuleInit() {
    if (admin.apps.length === 0) {
      const serviceAccount = this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON');
      if (serviceAccount) {
        admin.initializeApp({
          credential: admin.credential.cert(JSON.parse(serviceAccount)),
        });
      } else {
        this.logger.warn('FIREBASE_SERVICE_ACCOUNT_JSON not set — push notifications disabled');
      }
    }
  }

  async sendPushNotification(
    fcmToken: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<void> {
    if (admin.apps.length === 0) return;
    try {
      await admin.messaging().send({
        token: fcmToken,
        notification: { title, body },
        data,
        android: { priority: 'high' },
        apns: { payload: { aps: { sound: 'default' } } },
      });
    } catch (err) {
      this.logger.error(`FCM send failed: ${err.message}`);
    }
  }

  async sendToMultiple(fcmTokens: string[], title: string, body: string, data?: Record<string, string>): Promise<void> {
    if (admin.apps.length === 0 || !fcmTokens.length) return;
    const messages = fcmTokens.map((token) => ({
      token,
      notification: { title, body },
      data,
    }));
    try {
      await admin.messaging().sendEach(messages);
    } catch (err) {
      this.logger.error(`FCM multicast failed: ${err.message}`);
    }
  }
}
