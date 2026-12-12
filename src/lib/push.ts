import { eq } from "drizzle-orm";
import {
  sendNotification,
  setVapidDetails,
  type PushSubscription as WebPushSubscription,
} from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";

export interface PushNotificationPayload {
  id: string;
  title: string;
  body: string;
  link: string | null;
}

export function getVapidPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || null;
}

function getStatusCode(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return error.statusCode;
  }
  return undefined;
}

export async function sendPushNotification(
  userId: string,
  notification: PushNotificationPayload
): Promise<void> {
  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));

  if (subscriptions.length === 0) return;

  const publicKey = getVapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();

  if (!publicKey || !privateKey || !subject) {
    throw new Error("VAPID keys and subject are required to send push notifications.");
  }

  setVapidDetails(subject, publicKey, privateKey);

  const payload = JSON.stringify({
    title: notification.title,
    body: notification.body,
    tag: `fluxjour-${notification.id}`,
    url: notification.link?.startsWith("/") ? notification.link : "/dashboard",
  });

  const results = await Promise.allSettled(
    subscriptions.map(async (subscription) => {
      const browserSubscription: WebPushSubscription = {
        endpoint: subscription.endpoint,
        expirationTime: null,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      };

      try {
        await sendNotification(browserSubscription, payload);
      } catch (error) {
        const statusCode = getStatusCode(error);
        if (statusCode === 404 || statusCode === 410) {
          await db
            .delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, subscription.id));
          return;
        }
        throw error;
      }
    })
  );

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        `Push notification delivery failed for subscription ${subscriptions[index].id}:`,
        result.reason
      );
    }
  });
}
