// services/pushNotificationService.js
import admin from "../../config/firebase.js";
import * as schoolAdminModel from "../schooladmin/schooladmin.model.js";

class PushNotificationService {
  // Send to individual user (Token-based)
  async sendToUser(userId, notification) {
    const tokens = await schoolAdminModel.getUserDeviceTokens(userId);

    if (tokens.length === 0) {
      console.log(`No active tokens for user ${userId}`);
      return;
    }

    const message = {
      notification: {
        title: notification.title,
        body: notification.description,
      },
      data: {
        notification_id: notification.notification_id.toString(),
        type: "notification",
      },
      tokens: tokens,
    };

    try {
      const response = await admin.messaging().sendEachForMulticast(message);
      console.log(
        `Push sent to user ${userId}: ${response.successCount} success, ${response.failureCount} failed`,
      );

      // Handle failed tokens
      await this.handleFailedTokens(response, tokens);
    } catch (error) {
      console.error(`Error sending push to user ${userId}:`, error);
    }
  }

  // Send to topic (Bulk users)
  async sendToTopic(topic, notification) {
    const message = {
      notification: {
        title: notification.title,
        body: notification.description,
      },
      data: {
        notification_id: notification.notification_id.toString(),
        type: "notification",
      },
      topic: topic,
    };

    try {
      const response = await admin.messaging().send(message);
      console.log(`Push sent to topic ${topic}:`, response);
    } catch (error) {
      console.error(`Error sending push to topic ${topic}:`, error);
    }
  }

  // Subscribe user to topics
  async subscribeToTopics(userId, topics) {
    const tokens = await schoolAdminModel.getUserDeviceTokens(userId);

    if (tokens.length === 0) {
      console.log(`No active tokens for user ${userId} to subscribe`);
      return;
    }

    try {
      for (const topic of topics) {
        await admin.messaging().subscribeToTopic(tokens, topic);
        console.log(`Subscribed user ${userId} to topic ${topic}`);
      }
    } catch (error) {
      console.error(`Error subscribing user ${userId} to topics:`, error);
    }
  }

  // Handle failed tokens
  async handleFailedTokens(response, tokens) {
    const failedTokens = [];
 // SAHI — sirf invalid tokens deactivate karo
response.responses.forEach((resp, idx) => {
  if (
    !resp.success &&
    (resp.error?.code === "messaging/invalid-registration-token" ||
      resp.error?.code === "messaging/registration-token-not-registered")
  ) {
    failedTokens.push(tokens[idx]);
  }
});

    if (failedTokens.length > 0) {
      await schoolAdminModel.deactivateDeviceTokens(failedTokens);
      console.log(`Deactivated ${failedTokens.length} failed tokens`);
    }
  }
}

export default new PushNotificationService();
